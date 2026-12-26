// Decides which NParks Tracks lines HikeLah shows, and says why it dropped
// the rest. Pure (no network or files), so every rule is unit tested
// (tests/cleanTracks.test.ts). docs/opendata.md explains the rules.
//
// NParks draws its paths for park maintenance as well as for visitors, so the
// raw file has lines a family can't use: paths closed to walkers (mostly
// mountain-bike trails) and slips of the pen a few centimetres long.
//
// Not a rule: short scraps that touch nothing else. A Dec 2026 trial dropped
// 0.7 km of them, and one in Bedok Reservoir Park was a stepping stone the
// route network (lib/routeGraph.ts) bridges across, so the Bedok Reservoir
// loop came out 1.7 times its length.
// Each rule below removes one kind; every rebuild reports what each removed,
// in the pull request and in public/data/opendata-sources.json.

const METRES_PER_DEGREE = 111_320;

/** Lines shorter than this are drawing slips, not paths. */
export const MIN_LINE_METRES = 1;
/** Why a line was dropped, in words for the pull request. Order is the order the rules run. */
export const RULES = {
  'not-walkable': 'NParks marks it closed to walkers (ALLOW_WALKING is N)',
  'too-short': `Shorter than ${MIN_LINE_METRES} m: a slip in the drawing, not a path`,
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
  const keptLines = new Map();
  const kept = { lines: 0, km: 0, byType: {}, wheelchairFriendlyKm: 0 };

  for (const f of features) {
    const p = f.properties ?? {};
    const park = String(get(p, 'PARK') ?? '').trim();
    for (const line of linesOf(f.geometry)) {
      const metres = lineMetres(line);
      if (yesNo(get(p, 'ALLOW_WALKING')) === false) {
        tally(dropped['not-walkable'], metres, park);
        continue;
      }
      if (metres < MIN_LINE_METRES) {
        tally(dropped['too-short'], metres, park);
        continue;
      }
      if (!keptLines.has(f)) keptLines.set(f, []);
      keptLines.get(f).push(line);
      const type = String(get(p, 'TYPE') ?? '').trim() || '(no type)';
      kept.lines++;
      kept.km += metres / 1000;
      kept.byType[type] = (kept.byType[type] ?? 0) + metres / 1000;
      if (yesNo(get(p, 'ALLOW_WHEELING'))) kept.wheelchairFriendlyKm += metres / 1000;
    }
  }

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
