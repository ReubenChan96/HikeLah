import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { linkTrailTracks, type TrackCollection } from '@/lib/trailTracks';

// The lines of our trails only, built once at build time from the NParks
// Tracks file. The full file is 1.5 MB; this is a small fraction of it, so
// phones on mobile data load the explore map quickly.
export const dynamic = 'force-static';

const SOURCE = path.join(process.cwd(), 'public', 'data', 'merged-NParks-tracks.geojson');

export async function GET() {
  const source = JSON.parse(await readFile(SOURCE, 'utf8')) as TrackCollection;
  return Response.json(linkTrailTracks(source), {
    headers: { 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400' },
  });
}
