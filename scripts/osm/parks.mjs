// Walking paths for the parks that no data.gov.sg dataset maps, from
// OpenStreetMap. Kept in its own file, public/data/osm-park-paths.geojson,
// because OpenStreetMap data is under the Open Database Licence (ODbL), not
// the Singapore Open Data Licence: the licence covers that file only, and
// the map credits "© OpenStreetMap contributors" wherever its lines show.
//
// Run by .github/workflows/osm-refresh.yml (the Overpass API isn't reachable
// from every machine). Locally: node scripts/osm/parks.mjs

import { writeFile } from 'node:fs/promises';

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

// Ways people walk on. Roads and service lanes are left out.
const WALKABLE = 'footway|path|pedestrian|track|steps|cycleway|bridleway';
const ENDPOINT = 'https://overpass-api.de/api/interpreter';
export const OUTPUT = 'public/data/osm-park-paths.geojson';

/** @param {{ area?: string, bbox?: number[] }} park */
export function query({ area, bbox }) {
  const ways = `["highway"~"^(${WALKABLE})$"]["access"!~"^(private|no)$"]`;
  if (bbox) return `[out:json][timeout:60];\nway(${bbox.join(',')})${ways};\nout geom tags;`;
  const name = area.replace(/"/g, '\\"');
  return `[out:json][timeout:60];\narea["name"="${name}"]->.park;\nway(area.park)${ways};\nout geom tags;`;
}

/** One park's ways as GeoJSON LineStrings, with the tags a walker cares about. */
export function toFeatures(trail, elements) {
  return elements
    .filter(e => e.type === 'way' && Array.isArray(e.geometry) && e.geometry.length > 1)
    .map(e => ({
      type: 'Feature',
      properties: {
        trail,
        osmId: e.id,
        highway: e.tags?.highway ?? null,
        name: e.tags?.name ?? null,
        bridge: e.tags?.bridge === 'yes' || e.tags?.bridge === 'boardwalk' || null,
      },
      geometry: { type: 'LineString', coordinates: e.geometry.map(p => [Number(p.lon.toFixed(5)), Number(p.lat.toFixed(5))]) },
    }));
}

async function fetchPark(park) {
  const { trail } = park;
  const label = park.area ?? trail;
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'User-Agent': 'hikelah-open-data-script', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ data: query(park) }),
  });
  if (!response.ok) throw new Error(`Overpass ${response.status} for ${label}`);
  const json = await response.json();
  const features = toFeatures(trail, json.elements ?? []);
  if (features.length === 0) throw new Error(`No paths found for ${label}: check its name or box in OpenStreetMap`);
  return features;
}

async function main() {
  const features = [];
  const summary = [];
  for (const park of OSM_PARKS) {
    const found = await fetchPark(park);
    features.push(...found);
    summary.push(`- ${park.trail}: ${found.length} paths`);
    await new Promise(r => setTimeout(r, 2000)); // be kind to the public Overpass server
  }
  const collection = {
    type: 'FeatureCollection',
    licence: 'Open Database Licence (ODbL) 1.0, https://opendatacommons.org/licenses/odbl/1-0/',
    attribution: '© OpenStreetMap contributors, https://www.openstreetmap.org/copyright',
    downloaded: new Date().toISOString().slice(0, 10),
    features,
  };
  await writeFile(OUTPUT, `${JSON.stringify(collection)}\n`);
  console.log(`Wrote ${features.length} paths to ${OUTPUT}\n${summary.join('\n')}`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    await writeFile(process.env.GITHUB_STEP_SUMMARY, `## OpenStreetMap park paths (${collection.downloaded})\n\n${summary.join('\n')}\n`, { flag: 'a' });
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(error => {
    console.error(error.message);
    process.exit(1);
  });
}
