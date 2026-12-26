import { buildOverview } from '@/lib/pathNetwork';
import { loadPathTiles, loadStitchedPaths } from '@/lib/pathSource';

// Every NParks path for the island view, built once at build time.
export const dynamic = 'force-static';

export async function GET() {
  const overview = buildOverview(await loadStitchedPaths());
  // Which detail tiles exist, so the map never asks for an empty one.
  const tiles = [...(await loadPathTiles()).keys()].sort();
  return Response.json({ ...overview, tiles }, {
    headers: { 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400' },
  });
}
