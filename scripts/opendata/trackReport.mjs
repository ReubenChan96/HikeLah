// Reads NParks' own flags on each Tracks line and reports them, so every data
// refresh shows what NParks marks closed to walkers or fit for wheels. Pure
// (no network or files); tested in tests/trackReport.test.ts. docs/opendata.md
// explains how the map and routes use the flags.
//
// Nothing is dropped here. NParks marks 24.7 km (Aug 2025 data) closed to
// walkers, nearly all mountain-bike trails, but some may still be walkable in
// practice, so those lines stay in the data with walk = false: the map draws
// them as "Bike only (NParks)" and routes avoid them unless there's no other
// way. Dropping sub-metre lines and stray scraps was tried in Dec 2026 too:
// the route network (lib/routeGraph.ts) joins through them, and the Bedok
// Reservoir loop route came out 1.7 times its length without them.

const METRES_PER_DEGREE = 111_320;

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
const oneDp = n => Math.round(n * 10) / 10;

/**
 * Totals for the raw NParks Tracks features: km by track type, km NParks marks
 * fit for wheelchairs and prams, and the lines NParks marks closed to walkers,
 * with the metres in each park (most first).
 */
export function trackReport(features) {
  const total = { lines: 0, km: 0, byType: {}, wheelchairFriendlyKm: 0 };
  const closed = { lines: 0, km: 0, byPark: {} };
  for (const f of features) {
    const p = f.properties ?? {};
    const type = String(get(p, 'TYPE') ?? '').trim() || '(no type)';
    const park = String(get(p, 'PARK') ?? '').trim() || '(no park name)';
    for (const line of linesOf(f.geometry)) {
      const metres = lineMetres(line);
      total.lines++;
      total.km += metres / 1000;
      total.byType[type] = (total.byType[type] ?? 0) + metres / 1000;
      if (yesNo(get(p, 'ALLOW_WHEELING'))) total.wheelchairFriendlyKm += metres / 1000;
      if (yesNo(get(p, 'ALLOW_WALKING')) === false) {
        closed.lines++;
        closed.km += metres / 1000;
        closed.byPark[park] = (closed.byPark[park] ?? 0) + metres;
      }
    }
  }
  const sorted = (o, f) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, f(v)]));
  return {
    lines: total.lines,
    km: oneDp(total.km),
    wheelchairFriendlyKm: oneDp(total.wheelchairFriendlyKm),
    byType: sorted(total.byType, oneDp),
    closedToWalkers: { lines: closed.lines, km: oneDp(closed.km), byPark: sorted(closed.byPark, Math.round) },
  };
}

/** The pull request section for the report. */
export function trackReportMarkdown(report) {
  const closed = Object.entries(report.closedToWalkers.byPark);
  const out = [
    '### NParks path flags',
    '',
    `${report.lines} lines, ${report.km} km. NParks marks ${report.wheelchairFriendlyKm} km fit for wheelchairs and prams.`,
    '',
    `NParks marks ${report.closedToWalkers.km} km (${report.closedToWalkers.lines} lines) closed to walkers.`
      + ' They stay on the map as "Bike only (NParks)" and routes avoid them.',
  ];
  if (closed.length) {
    out.push('', '| Park | Metres closed to walkers |', '| --- | --- |', ...closed.map(([park, m]) => `| ${park} | ${m} |`));
  }
  return out.join('\n');
}
