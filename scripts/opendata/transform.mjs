// Pure transforms from raw data.gov.sg GeoJSON to the files HikeLah serves.
// No network or file access here, so every step can be unit tested
// (tests/opendata.test.ts).
//
// What was done by hand in May 2024, read from the git history
// (NParksTracks_w_Name.geojson -> public/data/merged-NParks-tracks.geojson):
//   1. Downloaded NParks Tracks as KML; converted it to GeoJSON.
//   2. Pulled PARK, TYPE, PARK_TYPE and PCN_LOOP out of the KML's HTML
//      "Description" table into park, type, park_type and pcn_loop.
//   3. Dissolved 8,740 segments into one feature per park (272), which kept
//      only the first segment's type, so mixed parks were coloured wrongly.
//   4. Exported with a zero height on every point at full precision (6.5 MB).
// This file repeats steps 1-2 (the source is now GeoJSON with real fields,
// and PCN_LOOP lives in its own dataset), fixes 3 by grouping on park + type,
// and replaces 4 with simplification and rounding (about 1.5 MB).

/** Singapore, with a margin. [minLng, minLat, maxLng, maxLat] */
export const SG_BBOX = [103.55, 1.13, 104.15, 1.48];

/** Track types the map legend knows (lib/trailLines.ts). Others render grey. */
export const KNOWN_TRACK_TYPES = [
  'Footpath', 'Cycle Track', 'Boardwalk/Trail', 'Staircase',
  'Pedestrian Overhead Bridge', 'Bridge/Drain Crossing', 'Underpass',
  'Service Track/Road',
];

const TOLERANCE_M = 3;
const METRES_PER_DEGREE = 111_320;

/** Douglas-Peucker on [lng, lat] with distances in metres (fine near the equator). */
export function simplifyLine(line, toleranceM = TOLERANCE_M) {
  if (line.length <= 2) return line;
  const M = METRES_PER_DEGREE;
  const [ax, ay] = line[0];
  const [bx, by] = line[line.length - 1];
  const dx = (bx - ax) * M;
  const dy = (by - ay) * M;
  const len2 = dx * dx + dy * dy;
  let worst = 0;
  let at = 0;
  for (let i = 1; i < line.length - 1; i++) {
    const px = (line[i][0] - ax) * M;
    const py = (line[i][1] - ay) * M;
    const t = len2 ? Math.max(0, Math.min(1, (px * dx + py * dy) / len2)) : 0;
    const d = Math.hypot(px - t * dx, py - t * dy);
    if (d > worst) { worst = d; at = i; }
  }
  if (worst <= toleranceM) return [line[0], line[line.length - 1]];
  return [
    ...simplifyLine(line.slice(0, at + 1), toleranceM).slice(0, -1),
    ...simplifyLine(line.slice(at), toleranceM),
  ];
}

/**
 * Drops any height and rounds to 5 decimal places (about 1 m).
 * @param {number[]} point [lng, lat] or [lng, lat, height]
 */
export const roundPoint = ([x, y]) => [Number(x.toFixed(5)), Number(y.toFixed(5))];

/** "ALEXANDRA  PC" -> "Alexandra Park Connector". */
export function parkName(raw) {
  return (raw ?? '').replace(/\s+/g, ' ').trim().toLowerCase()
    .replace(/\b\w/g, c => c.toUpperCase())
    .replace(/\bPk\b/g, 'Park')
    .replace(/\bPc\b/g, 'Park Connector');
}

/** Key for matching the same park across datasets. */
export const parkKey = raw => (raw ?? '').replace(/\s+/g, ' ').trim().toUpperCase();

/** Reads a property whatever its case (data.gov.sg has used both). */
export function prop(properties, name) {
  if (!properties) return undefined;
  return properties[name] ?? properties[name.toLowerCase()];
}

/** The lines of a LineString or MultiLineString; other geometry gives none. */
export function linesOf(geometry) {
  if (!geometry) return [];
  if (geometry.type === 'LineString') return [geometry.coordinates];
  if (geometry.type === 'MultiLineString') return geometry.coordinates;
  return [];
}

/**
 * Checks a raw download before anything is built from it. Throws with every
 * problem listed, so a bad or truncated download never reaches a pull request.
 */
export function validateCollection(raw, { name, minFeatures, required = ['PARK'] }) {
  const problems = [];
  if (raw?.type !== 'FeatureCollection' || !Array.isArray(raw.features)) {
    throw new Error(`${name}: not a GeoJSON FeatureCollection`);
  }
  const n = raw.features.length;
  if (n < minFeatures) problems.push(`only ${n} features, expected at least ${minFeatures}`);

  let lineFeatures = 0;
  let outside = 0;
  for (const f of raw.features) {
    const lines = linesOf(f.geometry);
    if (lines.length) lineFeatures++;
    for (const line of lines) {
      for (const p of line) {
        const [x, y] = p;
        if (!Number.isFinite(x) || !Number.isFinite(y) ||
            x < SG_BBOX[0] || y < SG_BBOX[1] || x > SG_BBOX[2] || y > SG_BBOX[3]) {
          outside++;
        }
      }
    }
  }
  if (lineFeatures < n * 0.95) problems.push(`${n - lineFeatures} of ${n} features are not lines`);
  if (outside) problems.push(`${outside} points fall outside Singapore (wrong coordinate system?)`);

  // A field counts as missing only when the key is absent. A null value is
  // normal: NParks leaves PARK empty on paths outside any named park.
  const has = (p, field) => !!p && (field in p || field.toLowerCase() in p);
  for (const field of required) {
    const missing = raw.features.filter(f => !has(f.properties, field)).length;
    if (missing > n * 0.05) problems.push(`field ${field} is missing on ${missing} of ${n} features`);
  }
  if (problems.length) throw new Error(`${name}: ${problems.join('; ')}`);
}

/** Park key -> sorted loop names, from the Park Connector Loop dataset. */
export function loopsByPark(loopsRaw) {
  const map = new Map();
  for (const f of loopsRaw.features) {
    const park = parkKey(prop(f.properties, 'PARK'));
    const loop = parkName(prop(f.properties, 'PCN_LOOP'));
    if (!park || !loop) continue;
    if (!map.has(park)) map.set(park, new Set());
    map.get(park).add(loop);
  }
  return new Map([...map].map(([k, v]) => [k, [...v].sort()]));
}

function group(features, propsOf) {
  const groups = new Map();
  for (const f of features) {
    const lines = linesOf(f.geometry);
    if (!lines.length) continue;
    const props = propsOf(f.properties ?? {});
    const key = JSON.stringify(props);
    if (!groups.has(key)) groups.set(key, { properties: props, lines: [] });
    // Simplify first, then round, as the original tracks file was built.
    // Rounding first snaps nearby points together, which joins paths that
    // aren't joined and lets lib/routeGraph.ts take shortcuts.
    groups.get(key).lines.push(
      ...lines.map(l => simplifyLine(l).map(roundPoint)).filter(l => l.length >= 2),
    );
  }
  return [...groups.values()]
    .sort((a, b) => JSON.stringify(a.properties).localeCompare(JSON.stringify(b.properties)))
    .map(({ properties, lines }) => ({
      type: 'Feature',
      properties,
      geometry: { type: 'MultiLineString', coordinates: lines },
    }));
}

/**
 * NParks Tracks -> one MultiLineString per park and track type, with the
 * park connector loop(s) the park belongs to, as pcn_loop.
 */
export function buildTracks(tracksRaw, loopsRaw) {
  const loops = loopsRaw ? loopsByPark(loopsRaw) : new Map();
  const features = group(tracksRaw.features, p => ({
    park: parkName(prop(p, 'PARK')),
    type: (prop(p, 'TYPE') ?? '').trim(),
    park_type: (prop(p, 'PARK_TYPE') ?? '').trim(),
    pcn_loop: (loops.get(parkKey(prop(p, 'PARK'))) ?? []).join(' / '),
  }));
  return { type: 'FeatureCollection', features };
}

/** Park Connector Loop -> one MultiLineString per loop and connector. */
export function buildLoops(loopsRaw) {
  const features = group(loopsRaw.features, p => ({
    loop: parkName(prop(p, 'PCN_LOOP')),
    park: parkName(prop(p, 'PARK')),
  }));
  return { type: 'FeatureCollection', features };
}

/** What changed between the file in the repo and the new build, for the PR. */
export function diffCollections(before, after, labelOf) {
  const count = fc => {
    const m = new Map();
    for (const f of fc?.features ?? []) {
      const label = labelOf(f.properties);
      m.set(label, (m.get(label) ?? 0) + f.geometry.coordinates.length);
    }
    return m;
  };
  const a = count(before);
  const b = count(after);
  const added = [...b.keys()].filter(k => !a.has(k)).sort();
  const removed = [...a.keys()].filter(k => !b.has(k)).sort();
  const changed = [...b.keys()].filter(k => a.has(k) && a.get(k) !== b.get(k)).sort();
  const lines = fc => (fc?.features ?? []).reduce((n, f) => n + f.geometry.coordinates.length, 0);
  return { linesBefore: lines(before), linesAfter: lines(after), added, removed, changed };
}

/** Track types in a build that the map legend doesn't know. */
export function unknownTypes(tracks) {
  const types = new Set(tracks.features.map(f => f.properties.type));
  return [...types].filter(t => !KNOWN_TRACK_TYPES.includes(t)).sort();
}

const list = (items, max = 15) =>
  items.length <= max ? items.join(', ') : `${items.slice(0, max).join(', ')} and ${items.length - max} more`;

/** Markdown summary used as the pull request description. */
export function summaryMarkdown({ sources, diffs, warnings }) {
  const out = ['## Open data refresh', '', '| Dataset | data.gov.sg last updated | Features downloaded |', '| --- | --- | --- |'];
  for (const s of sources) out.push(`| [${s.name}](${s.page}) | ${s.lastUpdatedAt ?? 'unknown'} | ${s.features} |`);
  for (const [label, d] of Object.entries(diffs)) {
    out.push('', `### ${label}`, '', `Lines: ${d.linesBefore} before, ${d.linesAfter} after.`);
    if (d.added.length) out.push(`- **Added (${d.added.length}):** ${list(d.added)}`);
    if (d.removed.length) out.push(`- **Removed (${d.removed.length}):** ${list(d.removed)}`);
    if (d.changed.length) out.push(`- **Changed (${d.changed.length}):** ${list(d.changed)}`);
    if (!d.added.length && !d.removed.length && !d.changed.length) out.push('- No change.');
  }
  if (warnings.length) out.push('', '### Check these', '', ...warnings.map(w => `- ${w}`));
  out.push('', 'Built by `npm run data:build` (scripts/opendata). Merging deploys the new map data; it never writes to the database.');
  return out.join('\n');
}
