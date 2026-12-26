// Validates /api/weather's query. Kept out of the route file because Next.js
// only allows HTTP handlers and config to be exported from route.ts.

import { REGIONS, type Region } from '@/lib/regions';

// Singapore with a margin; anything outside is a bad request, not a cache key.
const SG_BOUNDS = { minLat: 1.1, maxLat: 1.5, minLng: 103.55, maxLng: 104.15 };

export function parseWeatherQuery(params: URLSearchParams):
  | { lat: number | null; lng: number | null; region: Region }
  | { error: string } {
  const regionParam = params.get('region') ?? 'central';
  if (!(REGIONS as readonly string[]).includes(regionParam)) return { error: 'Unknown region' };
  const region = regionParam as Region;

  const latParam = params.get('lat');
  const lngParam = params.get('lng');
  if (latParam === null && lngParam === null) return { lat: null, lng: null, region };

  const lat = Number(latParam);
  const lng = Number(lngParam);
  const inside =
    Number.isFinite(lat) && Number.isFinite(lng) &&
    lat >= SG_BOUNDS.minLat && lat <= SG_BOUNDS.maxLat &&
    lng >= SG_BOUNDS.minLng && lng <= SG_BOUNDS.maxLng;
  if (!inside) return { error: 'lat and lng must be a point in Singapore' };
  return { lat, lng, region };
}
