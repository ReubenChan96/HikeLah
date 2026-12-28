import ROUTE_LENGTHS from '@/lib/routeLengths.json';

// One length for a trail wherever the site shows it: its page, the Explore
// list and panel, the landing page and search results. Our traced route's
// length when it's within 10% of the published one (or there's no published
// one), because the stop distances come from it. Further off, the published
// length, because the trace strays or covers only part of the trail.

// 10%: on an all-day walk, 15% is over an hour of walking.
export const ROUTE_LENGTH_TOLERANCE = 0.1;

/** The traced length of each trail's map route, in km. tests/routes.test.ts keeps it current. */
export const routeLengths: Record<string, number> = ROUTE_LENGTHS;

/** Whether a traced route is close enough to the published length to show its own. */
export function routeLengthTrusted(publishedKm: number | null, routeKm: number): boolean {
  return publishedKm === null || Math.abs(routeKm / publishedKm - 1) <= ROUTE_LENGTH_TOLERANCE;
}

/** The length to show for a trail, in km, or null when we have none. */
export function trailLengthKm(trail: { name: string; lengthKm: number | null }): number | null {
  const routeKm = routeLengths[trail.name];
  if (routeKm === undefined) return trail.lengthKm;
  // One decimal, like the published lengths: 36.8 km, not 36.84 km.
  return routeLengthTrusted(trail.lengthKm, routeKm) ? Math.round(routeKm * 10) / 10 : trail.lengthKm;
}
