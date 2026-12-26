// Decides which NParks Tracks lines HikeLah shows, and says why it dropped
// the rest. Pure (no network or files), so every rule is unit tested
// (tests/cleanTracks.test.ts). docs/opendata.md explains the rules.
//
// NParks draws its paths for park maintenance as well as for visitors, so the
// raw file has lines a family can't use: paths closed to walkers, slips of
// the pen a few centimetres long, and short scraps that touch nothing else.
// Each rule below removes one kind; every rebuild reports what each removed,
// in the pull request and in public/data/opendata-sources.json.

const METRES_PER_DEGREE = 111_320;

/** Lines shorter than this are drawing slips, not paths. */
export const MIN_LINE_METRES = 1;
/** A connected piece of path shorter than this in total is a stray scrap. */
export const STRAY_PIECE_METRES = 50;
/** Lines this close count as connected: the gap the route network bridges (BRIDGE_METRES in lib/routeGraph.ts). */
export const TOUCH_METRES = 40;
/** Lines are sampled this often when checking what touches what. */
const SAMPLE_METRES = 5;

/** Why a line was dropped, in words for the pull request. Order is the order the rules run. */
export const RULES = {
  'not-walkable': 'NParks marks it closed to walkers (ALLOW_WALKING is N)',
  'too-short': `Shorter than ${MIN_LINE_METRES} m: a slip in the drawing, not a path`,
  'stray-piece': `A scrap under ${STRAY_PIECE_METRES} m in total that touches no other path within ${TOUCH_METRES} m`,
};

/** "Y" -> true, "N" -> false, anything else (blank, missing, new codes) -> null. */
export function yesNo(value) {
  const s = String(value ?? '').trim().toUpperCase();
  if (s === 'Y' || s === 'YES') return true;
  if (s === 'N' || s === 'NO') return false;
  return null;
}

/** Reads a property whatever its case. */
const get = (p, name) => p?.[name] ?? p?.[name.toLowerCase()];

/** Metres along a [lng, lat] line (flat-earth, fine at Singapore's size). */
export function lineMetres(line) {
  let total = 0;
  for (let i = 1; i < line.length; i++) {
    total += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]) * METRES_PER_DEGREE;
  }
  return total;
}

const linesOf = g => (g?.type === 'LineString' ? [g.coordinates] : g?.type === 'MultiLineString' ? g.coordinates : []);

/** Points along a line at least every SAMPLE_METRES, ends included. */
function samples(line) {
  const out = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1];
    const [bx, by] = line[i];
    const steps = Math.ceil((Math.hypot(bx - ax, by - ay) * METRES_PER_DEGREE) / SAMPLE_METRES);
    for (let s = 1; s <= steps; s++) out.push([ax + ((bx - ax) * s) / steps, ay + ((by - ay) * s) / steps]);
  }
  return out;
}

/** Which connected piece each line is in: lines within TOUCH_METRES of each other share one. */
export function pieces(lines) {
  const parent = lines.map((_, i) => i);
  const find = i => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  const cell = TOUCH_METRES / METRES_PER_DEGREE;
  const grid = new Map();
  const pts = lines.map(samples);
  pts.forEach((ps, i) => {
    for (const [x, y] of ps) {
      const key = `${Math.floor(x / cell)}:${Math.floor(y / cell)}`;
      const list = grid.get(key);
      if (list) list.push([x, y, i]);
      else grid.set(key, [[x, y, i]]);
    }
  });
  pts.forEach((ps, i) => {
    for (const [x, y] of ps) {
      const cx = Math.floor(x / cell);
      const cy = Math.floor(y / cell);
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          for (const [ox, oy, j] of grid.get(`${cx + dx}:${cy + dy}`) ?? []) {
            if (j === i || find(i) === find(j)) continue;
            if (Math.hypot(ox - x, oy - y) * METRES_PER_DEGREE <= TOUCH_METRES) parent[find(i)] = find(j);
          }
        }
      }
    }
  });
  return lines.map((_, i) => find(i));
}

const emptyTally = () => ({ lines: 0, km: 0, byPark: {} });

function tally(t, metres, park) {
  t.lines++;
  t.km += metres / 1000;
  const key = park || '(no park name)';
  t.byPark[key] = (t.byPark[key] ?? 0) + metres;
}

/** Rounded totals, with metres dropped in every park, most first. */
const round = t => ({
  lines: t.lines,
  km: Math.round(t.km * 10) / 10,
  byPark: Object.fromEntries(Object.entries(t.byPark).sort((a, b) => b[1] - a[1]).map(([k, m]) => [k, Math.round(m)])),
});

/**
 * Runs the rules over raw NParks Tracks features. Returns the features with
 * only their kept lines (features left with none are dropped) and a report:
 * lines and km dropped by each rule, with the metres dropped in each park, and what
 * was kept, by track type, plus how much of it NParks marks fit for wheels
 * (wheelchairs and prams).
 */
export function cleanTracks(features) {
  const dropped = Object.fromEntries(Object.keys(RULES).map(rule => [rule, emptyTally()]));
  const candidates = [];

  for (const f of features) {
    const p = f.properties ?? {};
    const park = String(get(p, 'PARK') ?? '').trim();
    for (const line of linesOf(f.geometry)) {
      const metres = lineMetres(line);
      if (yesNo(get(p, 'ALLOW_WALKING')) === false) tally(dropped['not-walkable'], metres, park);
      else if (metres < MIN_LINE_METRES) tally(dropped['too-short'], metres, park);
      else candidates.push({ f, line, metres, park });
    }
  }

  const piece = pieces(candidates.map(c => c.line));
  const pieceMetres = new Map();
  piece.forEach((id, i) => pieceMetres.set(id, (pieceMetres.get(id) ?? 0) + candidates[i].metres));

  const keptLines = new Map();
  const kept = { lines: 0, km: 0, byType: {}, wheelchairFriendlyKm: 0 };
  candidates.forEach((c, i) => {
    if (pieceMetres.get(piece[i]) < STRAY_PIECE_METRES) {
      tally(dropped['stray-piece'], c.metres, c.park);
      return;
    }
    if (!keptLines.has(c.f)) keptLines.set(c.f, []);
    keptLines.get(c.f).push(c.line);
    const type = String(get(c.f.properties, 'TYPE') ?? '').trim() || '(no type)';
    kept.lines++;
    kept.km += c.metres / 1000;
    kept.byType[type] = (kept.byType[type] ?? 0) + c.metres / 1000;
    if (yesNo(get(c.f.properties, 'ALLOW_WHEELING'))) kept.wheelchairFriendlyKm += c.metres / 1000;
  });

  const out = [...keptLines].map(([f, lines]) => ({
    ...f,
    geometry: { type: 'MultiLineString', coordinates: lines },
  }));
  const oneDp = n => Math.round(n * 10) / 10;
  return {
    features: out,
    report: {
      kept: {
        lines: kept.lines,
        km: oneDp(kept.km),
        wheelchairFriendlyKm: oneDp(kept.wheelchairFriendlyKm),
        byType: Object.fromEntries(Object.entries(kept.byType).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, oneDp(v)])),
      },
      dropped: Object.fromEntries(Object.entries(dropped).map(([k, t]) => [k, round(t)])),
    },
  };
}

/** The clean-up section of the pull request description. */
export function cleanupMarkdown(report) {
  const out = [
    '### What the clean-up dropped',
    '',
    '| Rule | Lines | km | Examples |',
    '| --- | --- | --- | --- |',
  ];
  for (const [rule, t] of Object.entries(report.dropped)) {
    const top = Object.keys(t.byPark).slice(0, 5).join(', ');
    out.push(`| ${RULES[rule] ?? rule} | ${t.lines} | ${t.km} | ${top || '-'} |`);
  }
  out.push(
    '',
    `Kept ${report.kept.lines} lines, ${report.kept.km} km, of which NParks marks ${report.kept.wheelchairFriendlyKm} km fit for wheelchairs and prams.`,
  );
  for (const [rule, t] of Object.entries(report.dropped)) {
    const parks = Object.entries(t.byPark);
    if (!parks.length) continue;
    out.push(
      '',
      `<details><summary>${rule}: metres dropped in each of ${parks.length} parks</summary>`,
      '',
      parks.map(([park, m]) => `${park} ${m} m`).join('; '),
      '',
      '</details>',
    );
  }
  return out.join('\n');
}
