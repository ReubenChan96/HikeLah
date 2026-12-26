import { mrtNearTrail } from '@/lib/mrtSource';
import { trailMetadata } from '@/lib/trailMetadata';
import { trailPin } from '@/lib/trailNavigation';

/** An MRT station near a trail, at its exit closest to the trail. */
export interface TrailStation {
  station: string;
  lat: number;
  lng: number;
}

// The nearest stations to each trail, by trail name, for the Explore map's
// tags. Built once at build time from LTA's exits, like the trail page's list.
export const dynamic = 'force-static';

export async function GET() {
  const byTrail: Record<string, TrailStation[]> = {};
  for (const name of Object.keys(trailMetadata)) {
    const near = await mrtNearTrail(name, trailPin(name, null));
    if (near.length > 0) byTrail[name] = near.map(({ station, lat, lng }) => ({ station, lat, lng }));
  }
  return Response.json(byTrail, {
    headers: { 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400' },
  });
}
