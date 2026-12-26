import rawSources from '@/public/data/opendata-sources.json';

// Written by `npm run data:build` (scripts/opendata.mjs) each time the map
// data is rebuilt, so the map credit on /explore always names the right date.
interface OpenDataSources {
  accessedOn: string;
  datasets: Record<string, { name: string; lastUpdatedAt: string | null }>;
}

const sources = rawSources as OpenDataSources;

/** "NParks Tracks and Park Connector Loop accessed on 25 December 2026" */
export function openDataCredit(data: OpenDataSources = sources): string {
  const names = Object.values(data.datasets).map(d => d.name);
  const joined = names.length > 1
    ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
    : names[0] ?? 'NParks';
  const date = new Date(`${data.accessedOn}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });
  return `${joined} accessed on ${date}`;
}
