import { networkPicture } from '@/lib/networkPicture';
import { loadLoops, loadStitchedPaths } from '@/lib/pathSource';

// The path network as a picture for the home page, built once at build time.
export const dynamic = 'force-static';

export async function GET() {
  return new Response(networkPicture(await loadStitchedPaths(), await loadLoops()), {
    headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' },
  });
}
