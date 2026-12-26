import { linkTrailTracks } from '@/lib/trailTracks';
import { loadTracks } from '@/lib/pathSource';

// The lines of our trails only, built once at build time from the NParks
// Tracks file, so the explore map can highlight a trail without the rest.
export const dynamic = 'force-static';

export async function GET() {
  return Response.json(linkTrailTracks(await loadTracks()), {
    headers: { 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400' },
  });
}
