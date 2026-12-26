import { loadRoutes } from '@/lib/pathSource';

// The walks in lib/routes.ts, each traced along the NParks path network into
// one continuous line with its stops and distance. Built once at build time.
export const dynamic = 'force-static';

export async function GET() {
  return Response.json(await loadRoutes(), {
    headers: { 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400' },
  });
}
