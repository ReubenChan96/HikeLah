import { buildOverview } from '@/lib/pathNetwork';
import { loadStitchedPaths } from '@/lib/pathSource';

// Every NParks path for the island view, built once at build time.
export const dynamic = 'force-static';

export async function GET() {
  return Response.json(buildOverview(await loadStitchedPaths()), {
    headers: { 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400' },
  });
}
