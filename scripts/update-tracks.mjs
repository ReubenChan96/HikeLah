// Refreshes public/data/merged-NParks-tracks.geojson from data.gov.sg.
// Usage: npm run data:tracks            (downloads)
//        npm run data:tracks -- in.geojson  (uses a local copy)
// Behind a proxy, set NODE_USE_ENV_PROXY=1.
import { readFile, writeFile } from 'node:fs/promises';

const DATASET_ID = 'd_306cc1018cb733346681883ee6d73054'; // "NParks Tracks_New"
const OUT = new URL('../public/data/merged-NParks-tracks.geojson', import.meta.url);
const TOLERANCE_M = 3;
const MIN_FEATURES = 5000; // refuse a truncated or wrong download

async function download() {
  const api = `https://api-open.data.gov.sg/v1/public/api/datasets/${DATASET_ID}/poll-download`;
  const poll = await (await fetch(api)).json();
  if (!poll.data?.url) throw new Error(`No download link: ${JSON.stringify(poll)}`);
  const res = await fetch(poll.data.url);
  if (!res.ok) throw new Error(`Download failed: ${res.status}`);
  return res.text();
}

// Douglas-Peucker on [lng, lat], with distances in metres (fine at Singapore's latitude).
function simplify(line) {
  if (line.length <= 2) return line;
  const M = 111_320;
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
  if (worst <= TOLERANCE_M) return [line[0], line[line.length - 1]];
  return [...simplify(line.slice(0, at + 1)).slice(0, -1), ...simplify(line.slice(at))];
}

const round = ([x, y]) => [Number(x.toFixed(5)), Number(y.toFixed(5))];

const titleCase = s =>
  (s ?? '').replace(/\s+/g, ' ').trim().toLowerCase()
    .replace(/\b\w/g, c => c.toUpperCase())
    .replace(/\bPk\b/g, 'Park')
    .replace(/\bPc\b/g, 'Park Connector');

const input = process.argv[2];
const source = JSON.parse(input ? await readFile(input, 'utf8') : await download());
if (!(source.features?.length >= MIN_FEATURES)) {
  throw new Error(`Expected at least ${MIN_FEATURES} features, got ${source.features?.length}`);
}

const groups = new Map();
for (const { geometry, properties: p } of source.features) {
  if (!geometry) continue;
  const props = { park: titleCase(p.PARK), type: p.TYPE ?? '', park_type: p.PARK_TYPE ?? '' };
  const key = JSON.stringify(props);
  if (!groups.has(key)) groups.set(key, { properties: props, lines: [] });
  const lines = geometry.type === 'LineString' ? [geometry.coordinates] : geometry.coordinates;
  groups.get(key).lines.push(...lines.map(l => simplify(l).map(round)));
}

const features = [...groups.values()].map(({ properties, lines }) => ({
  type: 'Feature',
  properties,
  geometry: { type: 'MultiLineString', coordinates: lines },
}));

const json = JSON.stringify({ type: 'FeatureCollection', features });
await writeFile(OUT, json);
console.log(`${source.features.length} segments -> ${features.length} features, ${(json.length / 1e6).toFixed(1)} MB`);
