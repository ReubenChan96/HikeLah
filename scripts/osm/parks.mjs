// Walking paths for the parks that no data.gov.sg dataset maps, from
// OpenStreetMap. Kept in its own file, public/data/osm-park-paths.geojson,
// because OpenStreetMap data is under the Open Database Licence (ODbL), not
// the Singapore Open Data Licence: the licence covers that file only, and
// whichever change first draws its lines must show "© OpenStreetMap
// contributors" wherever they appear, with a test for it.
//
// Run by .github/workflows/osm-refresh.yml (the Overpass API isn't reachable
// from every machine). Locally: node scripts/osm/parks.mjs

import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export const OSM_PARKS = [
  // trail: the trail's name in our database. area: the park's name in
  // OpenStreetMap, or bbox: [south, west, north, east] where no area fits.
  { trail: 'Sungei Buloh Wetland Reserve', area: 'Sungei Buloh Wetland Reserve' },
  { trail: 'Kranji Marshes', area: 'Kranji Marshes' },
  { trail: 'Coney Island Park', area: 'Coney Island Park' },
  { trail: 'Bidadari Park Connector', area: 'Bidadari Park' },
  // Sentosa as a whole is mostly resorts, so only the Imbiah nature area.
  { trail: 'Sentosa Nature Trails', bbox: [1.2505, 103.8115, 1.2585, 103.8235] },
];

// Gaps between pathways on a long route, where no open government dataset
// maps the way across: footpaths, crossings and the quieter streets in a box
// around each one, so the route can be traced on them instead of drawn as a
// straight line. link: the route's id in lib/routes.ts.
export const OSM_LINKS = [
  // Adam Park Connector up to the Lornie Trail, wide enough to find a way
  // round the Kheam Hock steps along Adam and Lornie Roads.
  { trail: 'Coast to Coast Trail', link: 'coast-to-coast', bbox: [1.329, 103.812, 1.34, 103.821] },
  // The Lornie Trail's east end up Thomson Road to the Upper Thomson connector.
  { trail: 'Coast to Coast Trail', link: 'coast-to-coast', bbox: [1.3395, 103.8255, 1.369, 103.84] },
  // Punggol Waterway to the Coney Island bridge.
  { trail: 'Coast to Coast Trail', link: 'coast-to-coast', bbox: [1.407, 103.904, 1.417, 103.9165] },
];


// Ways people walk on. Roads and service lanes are left out.
const WALKABLE = 'footway|path|pedestrian|track|steps|cycleway|bridleway';
// For the gaps, streets a walker can use too: footpaths beside roads are often
// mapped as part of the road, as on Thomson Road, which the Coast to Coast
// guide walks along. Expressways and their ramps are left out.
const LINK_WALKABLE = `${WALKABLE}|living_street|residential|service|unclassified|tertiary|secondary|primary`;
const ENDPOINT = 'https://overpass-api.de/api/interpreter';
export const OUTPUT = 'public/data/osm-park-paths.geojson';

// Singapore, [south, west, north, east]: an area name can match a park
// anywhere in the world, so every query and every point stays inside this.
export const SINGAPORE = [1.13, 103.55, 1.48, 104.1];
const inSingapore = ([lon, lat]) =>
  lat >= SINGAPORE[0] && lat <= SINGAPORE[2] && lon >= SINGAPORE[1] && lon <= SINGAPORE[3];

/** @param {{ area?: string, bbox?: number[], link?: string }} park */
export function query({ area, bbox, link }) {
  const ways = `["highway"~"^(${link ? LINK_WALKABLE : WALKABLE})$"]["access"!~"^(private|no)$"]["foot"!~"^(no)$"]`;
  if (bbox) return `[out:json][timeout:60];\nway(${bbox.join(',')})${ways};\nout geom tags;`;
  const name = area.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return `[out:json][timeout:60];\narea["name"="${name}"]->.park;\nway(area.park)(${SINGAPORE.join(',')})${ways};\nout geom tags;`;
}

/**
 * One park's ways as GeoJSON LineStrings, with the tags a walker cares about.
 * @param {string} trail
 * @param {any[]} elements
 * @param {string | null} [link]
 */
export function toFeatures(trail, elements, link = null) {
  return elements
    .filter(e => e.type === 'way' && Array.isArray(e.geometry) && e.geometry.length > 1)
    .filter(e => e.geometry.every(p => inSingapore([p.lon, p.lat])))
    .map(e => ({
      type: 'Feature',
      properties: {
        trail,
        ...(link ? { link } : {}),
        osmId: e.id,
        highway: e.tags?.highway ?? null,
        name: e.tags?.name ?? null,
        bridge: e.tags?.bridge === 'yes' || e.tags?.bridge === 'boardwalk' || null,
        // For the gaps: a roof overhead, an underpass, and road crossings, so
        // a route can favour shelter and cross main roads where it's safe.
        covered: ['yes', 'roof', 'arcade', 'colonnade'].includes(e.tags?.covered) || null,
        tunnel: e.tags?.tunnel === 'yes' || e.tags?.tunnel === 'building_passage' || null,
        crossing: e.tags?.footway === 'crossing' ? (e.tags?.crossing ?? 'unmarked') : null,
      },
      geometry: { type: 'LineString', coordinates: e.geometry.map(p => [Number(p.lon.toFixed(5)), Number(p.lat.toFixed(5))]) },
    }));
}

/** The file we write: the paths with their licence, credit and download date. */
export function buildCollection(features, date) {
  return {
    type: 'FeatureCollection',
    licence: 'Open Database Licence (ODbL) 1.0, https://opendatacommons.org/licenses/odbl/1-0/',
    attribution: '© OpenStreetMap contributors, https://www.openstreetmap.org/copyright',
    downloaded: date.toISOString().slice(0, 10),
    features,
  };
}

export async function fetchPark(park) {
  const { trail } = park;
  const label = park.area ?? trail;
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'User-Agent': 'hikelah-open-data-script', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ data: query(park) }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!response.ok) throw new Error(`Overpass ${response.status} for ${label}`);
  const json = await response.json();
  // Overpass answers 200 with a remark when it runs out of time or memory,
  // and the paths are then only part of the park.
  if (json.remark) throw new Error(`Overpass: ${json.remark} for ${label}`);
  const features = toFeatures(trail, json.elements ?? [], park.link ?? null);
  if (features.length === 0) throw new Error(`No paths found for ${label}: check its name or box in OpenStreetMap`);
  return features;
}

async function main() {
  const features = [];
  const summary = [];
  for (const park of [...OSM_PARKS, ...OSM_LINKS]) {
    const found = await fetchPark(park);
    features.push(...found);
    summary.push(`- ${park.link ? `${park.trail} gap` : park.trail}: ${found.length} paths`);
    await new Promise(r => setTimeout(r, 2000)); // be kind to the public Overpass server
  }
  const collection = buildCollection(features, new Date());
  await writeFile(OUTPUT, `${JSON.stringify(collection)}\n`);
  console.log(`Wrote ${features.length} paths to ${OUTPUT}\n${summary.join('\n')}`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    await writeFile(process.env.GITHUB_STEP_SUMMARY, `## OpenStreetMap park paths (${collection.downloaded})\n\n${summary.join('\n')}\n`, { flag: 'a' });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(error.message);
    process.exit(1);
  });
}
