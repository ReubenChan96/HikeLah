import rawSources from '@/public/data/opendata-sources.json';

// Written by `npm run data:build` (scripts/opendata.mjs) each time the map
// data is rebuilt, so the map credit on /explore always names the right date.
interface OpenDataSources {
  accessedOn: string;
  datasets: Record<string, { name: string; lastUpdatedAt: string | null }>;
}

const sources = rawSources as OpenDataSources;

// The datasets drawn as map lines, or traced into the route lines (cycling
// paths join up the long park connector routes). Tourist Attractions has its
// own credit on the trail page (components/NearbyAttractions.tsx).
const MAP_LINE_DATASETS = ['tracks', 'loops', 'cycling'];

/** "NParks Tracks and Park Connector Loop accessed on 25 December 2026" */
export function openDataCredit(data: OpenDataSources = sources, keys = MAP_LINE_DATASETS): string {
  const names = Object.entries(data.datasets).filter(([k]) => keys.includes(k)).map(([, d]) => d.name);
  const joined = names.length > 1
    ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
    : names[0] ?? 'NParks';
  const date = new Date(`${data.accessedOn}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });
  return `${joined} accessed on ${date}`;
}

/** "June 2018": the month data.gov.sg says a dataset was last updated, or null. */
export function datasetUpdatedMonth(key: string, data: OpenDataSources = sources): string | null {
  const at = data.datasets[key]?.lastUpdatedAt;
  if (!at) return null;
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'Asia/Singapore' });
}

/** OpenStreetMap's credit, required by its licence wherever its paths are drawn. */
export const OSM_CREDIT = {
  text: '© OpenStreetMap contributors',
  url: 'https://www.openstreetmap.org/copyright',
};
