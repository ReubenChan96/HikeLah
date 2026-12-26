import { loadPathTiles } from '@/lib/pathSource';

// One detail tile of the NParks paths, about 4 km square. Every tile with
// paths in it is built at build time; any other tile is a 404.
export const dynamic = 'force-static';
export const dynamicParams = false;

export async function generateStaticParams() {
  const tiles = await loadPathTiles();
  return [...tiles.keys()].map(tile => ({ tile }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ tile: string }> }) {
  const { tile } = await params;
  const collection = (await loadPathTiles()).get(tile);
  if (!collection) return new Response('No paths in this tile', { status: 404 });
  return Response.json(collection, {
    headers: { 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400' },
  });
}
