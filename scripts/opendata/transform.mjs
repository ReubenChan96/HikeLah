// Pure transforms from raw data.gov.sg GeoJSON to the files HikeLah serves.
// No network or file access here, so every step can be unit tested
// (tests/opendata.test.ts).

import { cleanName, DROP, RENAME } from './attractionFixes.mjs';
import { trackReportMarkdown, yesNo } from './trackReport.mjs';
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

/** True when [lng, lat] is a real number inside Singapore. */
export function inSingapore([x, y]) {
  return Number.isFinite(x) && Number.isFinite(y) &&
    x >= SG_BBOX[0] && y >= SG_BBOX[1] && x <= SG_BBOX[2] && y <= SG_BBOX[3];
}

/**
 * Fields from a KML-style "Description" HTML table (<th>KEY</th><td>value</td>),
 * which data.gov.sg uses for some converted datasets. Empty when there is none.
 */
export function descriptionFields(properties) {
  const html = properties?.Description ?? properties?.description;
  if (typeof html !== 'string') return {};
  const out = {};
  for (const m of html.matchAll(/<th>\s*([^<]*?)\s*<\/th>\s*<td>([\s\S]*?)<\/td>/gi)) {
    out[m[1].trim()] = m[2];
  }
  return out;
}

/** A field from the properties or, failing that, the Description table. */
export function field(properties, name) {
  const direct = prop(properties, name);
  if (direct !== undefined && direct !== null && direct !== '') return direct;
  return descriptionFields(properties)[name];
}

/**
 * The [lng, lat] of a point feature: its Point geometry, or its LATITUDE and
 * LONGTITUDE fields (STB spells it that way) when the geometry is missing.
 */
export function pointOf(feature) {
  const g = feature?.geometry;
  if (g?.type === 'Point' && Array.isArray(g.coordinates)) {
    const [x, y] = g.coordinates.map(Number);
    if (Number.isFinite(x) && Number.isFinite(y)) return [x, y];
  }
  const lat = Number(field(feature?.properties, 'LATITUDE'));
  const lng = Number(field(feature?.properties, 'LONGTITUDE') ?? field(feature?.properties, 'LONGITUDE'));
  if (Number.isFinite(lat) && Number.isFinite(lng) && (lat || lng)) return [lng, lat];
  return null;
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', ndash: '-', mdash: '-', hellip: '...' };

// Windows-1252's characters in 0x80-0x9F, by code point, for fixMojibake.
const CP1252 = new Map([
  [0x20ac, 0x80], [0x201a, 0x82], [0x0192, 0x83], [0x201e, 0x84], [0x2026, 0x85], [0x2020, 0x86],
  [0x2021, 0x87], [0x02c6, 0x88], [0x2030, 0x89], [0x0160, 0x8a], [0x2039, 0x8b], [0x0152, 0x8c],
  [0x017d, 0x8e], [0x2018, 0x91], [0x2019, 0x92], [0x201c, 0x93], [0x201d, 0x94], [0x2022, 0x95],
  [0x2013, 0x96], [0x2014, 0x97], [0x02dc, 0x98], [0x2122, 0x99], [0x0161, 0x9a], [0x203a, 0x9b],
  [0x0153, 0x9c], [0x017e, 0x9e], [0x0178, 0x9f],
]);

/**
 * Repairs UTF-8 text that was read as Windows-1252 somewhere upstream, which
 * is how STB's file spells "Singapore's" as "Singaporeâ€™s". Text that isn't
 * like that comes back unchanged.
 */
export function fixMojibake(text) {
  if (!/[ÂÃâ][\u0080-\u00bf\u0152-\u2122]/.test(text)) return text;
  const bytes = [];
  for (const ch of text) {
    const c = ch.codePointAt(0);
    if (c < 0x100) bytes.push(c);
    else if (CP1252.has(c)) bytes.push(CP1252.get(c));
    else return text;
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bytes));
  } catch {
    return text;
  }
}

/** Plain text from STB's HTML snippets: tags dropped, entities decoded, spaces tidied. */
export function plainText(html) {
  if (html === undefined || html === null) return '';
  return fixMojibake(String(html))
    .replace(/<br\s*\/?>|<\/p>|<\/li>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, e) => ENTITIES[e.toLowerCase()] ?? m)
    .replace(/\s+/g, ' ')
    .trim();
}

/** Cuts text at a word boundary and adds an ellipsis. */
export function shorten(text, max = 160) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const at = cut.lastIndexOf(' ');
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,.;:-]+$/, '')}…`;
}

/** An https link, or null. STB stores some as "www.visitsingapore.com/..." */
export function httpsUrl(raw) {
  const text = plainText(raw);
  if (!text) return null;
  const withScheme = /^https?:\/\//i.test(text) ? text : /^www\./i.test(text) ? `https://${text}` : null;
  if (!withScheme) return null;
  try {
    const url = new URL(withScheme.replace(/^http:/i, 'https:'));
    return url.hostname.includes('.') ? url.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Checks a raw download before anything is built from it. Throws with every
 * problem listed, so a bad or truncated download never reaches a pull request.
 */
export function validateCollection(raw, { name, minFeatures, required = ['PARK'], points = false }) {
  const problems = [];
  if (raw?.type !== 'FeatureCollection' || !Array.isArray(raw.features)) {
    throw new Error(`${name}: not a GeoJSON FeatureCollection`);
  }
  const n = raw.features.length;
  if (n < minFeatures) problems.push(`only ${n} features, expected at least ${minFeatures}`);

  let shaped = 0;
  let outside = 0;
  for (const f of raw.features) {
    const coords = points
      ? [pointOf(f)].filter(Boolean)
      : linesOf(f.geometry).flat();
    if (coords.length) shaped++;
    for (const p of coords) if (!inSingapore(p)) outside++;
  }
  // A few attractions without a location are fine (they are dropped); lines are stricter.
  const kind = points ? 'points' : 'lines';
  const minShare = points ? 0.9 : 0.95;
  if (shaped < n * minShare) problems.push(`${n - shaped} of ${n} features are not ${kind}`);
  if (points ? outside > n * 0.05 : outside) {
    problems.push(`${outside} points fall outside Singapore (wrong coordinate system?)`);
  }

  // A field counts as missing only when the key is absent. A null value is
  // normal: NParks leaves PARK empty on paths outside any named park.
  const has = (p, field) => !!p && (field in p || field.toLowerCase() in p || field in descriptionFields(p));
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
    groups.get(key).lines.push(
      ...lines.map(l => simplifyLine(l.map(roundPoint))).filter(l => l.length >= 2),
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
 * NParks Tracks -> one MultiLineString per park, track type, walking and
 * wheelchair flags and width band, with the park connector loop(s) the park
 * belongs to, as pcn_loop.
 */
export function buildTracks(tracksRaw, loopsRaw) {
  const loops = loopsRaw ? loopsByPark(loopsRaw) : new Map();
  const features = group(tracksRaw.features, p => ({
    park: parkName(prop(p, 'PARK')),
    type: (prop(p, 'TYPE') ?? '').trim(),
    park_type: (prop(p, 'PARK_TYPE') ?? '').trim(),
    pcn_loop: (loops.get(parkKey(prop(p, 'PARK'))) ?? []).join(' / '),
    // NParks' own flags (true, false, or null when not recorded): open to
    // walkers, and fit for wheelchairs and prams. Then path width in metres
    // as NParks bands it (e.g. "<2.5").
    walk: yesNo(prop(p, 'ALLOW_WALKING')),
    wheel: yesNo(prop(p, 'ALLOW_WHEELING')),
    width: String(prop(p, 'PATH_WIDTH') ?? '').trim(),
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

/**
 * LTA Cycling Path Network -> one MultiLineString per town (LTA's CYL_PATH
 * field) and the agency that looks after the path. Only the lines feed the
 * route graph.
 */
export function buildCycling(raw) {
  const features = group(raw.features, p => ({
    town: plainText(prop(p, 'CYL_PATH')) || '',
    agency: plainText(prop(p, 'AGENCY_MAINT')) || '',
  }));
  return { type: 'FeatureCollection', features };
}

/**
 * STB Tourist Attractions -> one Point per attraction with the few fields the
 * trail page shows. Cleans STB's page titles into place names and applies the
 * corrections in attractionFixes.mjs (closed, moved and renamed places). Drops
 * rows with no name or a location outside Singapore, and repeats of the same
 * name within 500 m. Sorted by name, so a rebuild of the same data gives the
 * same file.
 */
export function buildAttractions(raw, { drop = DROP, rename = RENAME } = {}) {
  const seen = new Map();
  for (const f of raw.features) {
    const p = f.properties ?? {};
    const cleaned = cleanName(plainText(field(p, 'PAGETITLE') ?? field(p, 'NAME') ?? field(p, 'Name')));
    const point = pointOf(f);
    if (!cleaned || cleaned in drop || !point || !inSingapore(point)) continue;
    const fix = rename[cleaned] ?? {};
    const name = fix.name ?? cleaned;
    const [lng, lat] = roundPoint(point);
    const key = name.toLowerCase();
    const dupe = seen.get(key);
    if (dupe && Math.hypot(dupe.lng - lng, dupe.lat - lat) * METRES_PER_DEGREE < 500) continue;
    const summary = fix.summary ?? (plainText(field(p, 'META_DESCRIPTION')) || plainText(field(p, 'OVERVIEW')));
    const postal = plainText(field(p, 'POSTALCODE'));
    const address = plainText(field(p, 'ADDRESS'));
    seen.set(dupe ? `${key}@${lng},${lat}` : key, {
      lng, lat,
      properties: {
        name,
        summary: shorten(summary),
        address: address && postal && !address.includes(postal) ? `${address}, Singapore ${postal}` : address,
        hours: shorten(plainText(field(p, 'OPENING_HOURS')), 120),
        url: httpsUrl(field(p, 'EXTERNAL_LINK')) ?? httpsUrl(field(p, 'URL_PATH')),
      },
    });
  }
  const features = [...seen.values()]
    .sort((a, b) => a.properties.name.localeCompare(b.properties.name) || a.lng - b.lng)
    .map(({ lng, lat, properties }) => ({
      type: 'Feature',
      properties,
      geometry: { type: 'Point', coordinates: [lng, lat] },
    }));
  return { type: 'FeatureCollection', features };
}

/**
 * LTA names some newer stations only by code. These are the ones in its Dec
 * 2026 data, checked against LTA's opening announcements (all open by
 * 26 Dec 2026). A code not listed here builds as "XX99 station" and is
 * flagged in the pull request, so add it here.
 */
export const STATION_CODES = {
  CC9: 'Paya Lebar MRT Station',
  CC30: 'Keppel MRT Station',
  CC31: 'Cantonment MRT Station',
  CC32: 'Prince Edward Road MRT Station',
  DT4: 'Hume MRT Station',
  DT18: 'Telok Ayer MRT Station',
  DT36: 'Xilin MRT Station',
  DT37: 'Sungei Bedok MRT Station',
  TE30: 'Bedok South MRT Station',
  TE31: 'Sungei Bedok MRT Station',
  NE18: 'Punggol Coast MRT Station',
};

const STATION_CODE = /^[A-Z]{2}\d{1,2}$/;

/** "BISHAN MRT STATION" -> "Bishan MRT Station"; "DT4" -> "Hume MRT Station". Keeps MRT and LRT in capitals. */
export function stationName(raw, codes = STATION_CODES) {
  const text = plainText(raw).toUpperCase();
  // "DT37 / TE31": an interchange named by both codes.
  const parts = text.split('/').map(p => p.trim()).filter(Boolean);
  if (parts.length && parts.every(p => STATION_CODE.test(p))) {
    const known = parts.map(p => codes[p]).find(Boolean);
    return known ?? `${parts.join(' / ')} station`;
  }
  return plainText(raw).toLowerCase().replace(/\b\w/g, c => c.toUpperCase())
    .replace(/\b(Mrt|Lrt)\b/g, m => m.toUpperCase());
}

/** Stations still named by an unknown code after a build, for the pull request's Check these. */
export function unknownStationCodes(exits) {
  return [...new Set(exits.features.map(f => f.properties.station).filter(s => / station$/.test(s)))].sort();
}

/** "A" or "EXIT A" -> "Exit A". */
export function exitLabel(raw) {
  const code = plainText(raw).replace(/^exit\s*/i, '').trim().toUpperCase();
  return code ? `Exit ${code}` : '';
}

/**
 * LTA MRT Station Exit -> one Point per exit with its station and exit
 * label. Drops exits with no station or a location outside Singapore, and
 * repeats of the same exit. Sorted, so a rebuild of the same data gives the
 * same file.
 */
export function buildExits(raw) {
  const seen = new Map();
  for (const f of raw.features) {
    const p = f.properties ?? {};
    const station = stationName(field(p, 'STATION_NA'));
    const point = pointOf(f);
    if (!station || !point || !inSingapore(point)) continue;
    const exit = exitLabel(field(p, 'EXIT_CODE'));
    const [lng, lat] = roundPoint(point);
    seen.set(`${station}|${exit}|${lng},${lat}`, { station, exit, lng, lat });
  }
  const features = [...seen.values()]
    .sort((a, b) => a.station.localeCompare(b.station) || a.exit.localeCompare(b.exit, 'en', { numeric: true }) || a.lng - b.lng)
    .map(({ station, exit, lng, lat }) => ({
      type: 'Feature',
      properties: { station, exit },
      geometry: { type: 'Point', coordinates: [lng, lat] },
    }));
  return { type: 'FeatureCollection', features };
}

/** Added, removed and changed attractions by name, for the PR. */
export function diffPoints(before, after, keyOf = p => p.name, unit = 'Places') {
  const index = fc => new Map((fc?.features ?? []).map(f => [keyOf(f.properties), JSON.stringify(f)]));
  const a = index(before);
  const b = index(after);
  return {
    linesBefore: a.size,
    linesAfter: b.size,
    added: [...b.keys()].filter(k => !a.has(k)).sort(),
    removed: [...a.keys()].filter(k => !b.has(k)).sort(),
    changed: [...b.keys()].filter(k => a.has(k) && a.get(k) !== b.get(k)).sort(),
    unit,
  };
}

/** Added, removed and moved MRT exits, for the PR. */
export const diffExits = (before, after) => diffPoints(before, after, p => `${p.station} ${p.exit}`.trim(), 'Exits');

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
export function summaryMarkdown({ sources, diffs, warnings, trackFlags = null, facilityClasses = null }) {
  const out = ['## Open data refresh', '', '| Dataset | data.gov.sg last updated | Features downloaded |', '| --- | --- | --- |'];
  for (const s of sources) out.push(`| [${s.name}](${s.page}) | ${s.lastUpdatedAt ?? 'unknown'} | ${s.features} |`);
  for (const [label, d] of Object.entries(diffs)) {
    out.push('', `### ${label}`, '', `${d.unit ?? 'Lines'}: ${d.linesBefore} before, ${d.linesAfter} after.`);
    if (d.added.length) out.push(`- **Added (${d.added.length}):** ${list(d.added)}`);
    if (d.removed.length) out.push(`- **Removed (${d.removed.length}):** ${list(d.removed)}`);
    if (d.changed.length) out.push(`- **Changed (${d.changed.length}):** ${list(d.changed)}`);
    if (!d.added.length && !d.removed.length && !d.changed.length) out.push('- No change.');
  }
  if (trackFlags) out.push('', trackReportMarkdown(trackFlags));
  if (facilityClasses) out.push('', facilityClassesMarkdown(facilityClasses));
  if (warnings.length) out.push('', '### Check these', '', ...warnings.map(w => `- ${w}`));
  out.push('', 'Built by `npm run data:build` (scripts/opendata). Merging deploys the new map data; it never writes to the database.');
  return out.join('\n');
}

// NParks Park Facilities: the CLASS values HikeLah shows on a trail page, and
// what it calls them. Matched on words, because NParks' list of classes is
// long (car parks, notice boards, map boards and more) and not published.
// Every class's count goes in the pull request, so a new class that should
// be here is easy to spot.
export const FACILITY_KINDS = [
  { kind: 'toilet', match: /\bTOILET/ },
  { kind: 'water', match: /\bDRINKING|\bWATER POINT|\bWATER COOLER/ },
  { kind: 'shelter', match: /\bSHELTER|\bPAVILION|\bGAZEBO/ },
  { kind: 'playground', match: /\bPLAYGROUND/ },
  // Park entrances: not shown, but they help pick where a trail starts (docs/starts.md).
  { kind: 'entrance', match: /\bACCESS POINT/ },
];

/** The kind HikeLah shows for a facility's CLASS, or null to leave it out. */
export function facilityKind(cls) {
  const text = String(cls ?? '').toUpperCase();
  return FACILITY_KINDS.find(k => k.match.test(text))?.kind ?? null;
}

/**
 * NParks Park Facilities -> one Point per toilet, drinking water point,
 * shelter or playground, with its kind.
 * Sorted, so a rebuild of the same data gives the same file. Also returns
 * every CLASS with its count, for the pull request.
 */
export function buildFacilities(raw) {
  const classes = {};
  const out = [];
  for (const f of raw.features) {
    const cls = plainText(field(f.properties, 'CLASS')) || '(none)';
    classes[cls] = (classes[cls] ?? 0) + 1;
    const kind = facilityKind(cls);
    const point = pointOf(f);
    if (!kind || !point || !inSingapore(point)) continue;
    const [lng, lat] = roundPoint(point);
    // NAME is mostly empty, "NULL" or a surface ("EPDM"), so it's kept only
    // for entrances, where it can name the road or gate.
    const name = kind === 'entrance' ? plainText(field(f.properties, 'NAME')) : '';
    const properties = name && !/^null$/i.test(name) ? { kind, name: shorten(name, 80) } : { kind };
    out.push({ type: 'Feature', properties, geometry: { type: 'Point', coordinates: [lng, lat] } });
  }
  out.sort((a, b) => a.properties.kind.localeCompare(b.properties.kind)
    || a.geometry.coordinates[0] - b.geometry.coordinates[0]
    || a.geometry.coordinates[1] - b.geometry.coordinates[1]);
  return { collection: { type: 'FeatureCollection', features: out }, classes };
}

/** Before and after counts of each kind of facility, for the pull request. */
export function diffFacilities(before, after) {
  const count = fc => {
    const m = {};
    for (const f of fc?.features ?? []) m[f.properties.kind] = (m[f.properties.kind] ?? 0) + 1;
    return m;
  };
  const a = count(before);
  const b = count(after);
  const kinds = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
  return {
    linesBefore: before?.features?.length ?? 0,
    linesAfter: after.features.length,
    added: [],
    removed: [],
    changed: kinds.filter(k => a[k] !== b[k]).map(k => `${k}: ${a[k] ?? 0} -> ${b[k] ?? 0}`),
    unit: 'Facilities',
  };
}

const HERITAGE_HOST = 'heritagetrees.nparks.gov.sg';

/**
 * "Common name: Kapok Tree. Found in Braddell Road, at Toa Payoh North" ->
 * { common: 'Kapok Tree', where: 'Braddell Road, at Toa Payoh North' }.
 * NParks also uses ";" before "found". Either part may be missing (some
 * rows end "Found in" with no place).
 */
export function treeDescription(text) {
  const plain = plainText(text);
  const tidy = s => (s ?? '').trim().replace(/[.;,\s]+$/, '');
  const afterName = plain.match(/common name\s*:\s*(.*)$/i)?.[1] ?? '';
  const common = tidy(afterName.split(/[.;]\s*(?=(?:found|located)\b)|;/i)[0]);
  const where = tidy(plain.match(/(?:found|located)\s+(?:in|at|along)\s+([^;]+)/i)?.[1]);
  return { common, where };
}

/**
 * NParks Heritage Trees -> one Point per tree: its common name, species,
 * where NParks says it is, its HT number and its NParks page (only links on
 * heritagetrees.nparks.gov.sg are kept). Sorted by HT number.
 */
export function buildTrees(raw) {
  const out = [];
  for (const f of raw.features) {
    const p = f.properties ?? {};
    const species = plainText(field(p, 'NAME'));
    const point = pointOf(f);
    if (!species || !point || !inSingapore(point)) continue;
    const { common, where } = treeDescription(field(p, 'DESCRIPTION'));
    const url = httpsUrl(field(p, 'HYPERLINK'));
    const [lng, lat] = roundPoint(point);
    out.push({
      type: 'Feature',
      properties: {
        name: common || species,
        species,
        where: shorten(where, 120),
        ht: plainText(field(p, 'HT')),
        url: url && new URL(url).hostname === HERITAGE_HOST ? url : null,
      },
      geometry: { type: 'Point', coordinates: [lng, lat] },
    });
  }
  out.sort((a, b) => a.properties.ht.localeCompare(b.properties.ht) || a.properties.name.localeCompare(b.properties.name));
  return { type: 'FeatureCollection', features: out };
}

/** Added, removed and changed heritage trees by HT number, for the pull request. */
export const diffTrees = (before, after) => diffPoints(before, after, p => `${p.ht} ${p.name}`.trim(), 'Trees');

/** NParks' facility classes with their counts, and which ones HikeLah shows. */
export function facilityClassesMarkdown(classes) {
  const rows = Object.entries(classes).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return [
    '### NParks facility classes',
    '',
    'HikeLah shows toilets, drinking water, shelters and playgrounds, and keeps access points, for picking starts (`FACILITY_KINDS` in scripts/opendata/transform.mjs). Add a class there if it belongs.',
    '',
    '| Class | Count | Shown as |',
    '| --- | --- | --- |',
    ...rows.map(([cls, n]) => `| ${cls} | ${n} | ${facilityKind(cls) ?? '-'} |`),
  ].join('\n');
}
