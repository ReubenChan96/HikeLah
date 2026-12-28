import { startIndex, type RouteSummary } from '@/lib/buildRoutes';
import type { LatLng } from '@/lib/geo';
import { haversineKm } from '@/lib/weather';

// "The walk" in the trail panel: a linked route (lib/routes.ts) in words, stop
// by stop. Every distance comes from the traced route, and a closure shows on
// a stop only when the notice's own text names that place.

export interface WalkStop {
  name: string;
  /** "Start", how far from the start it is, or empty when the trace is off. */
  distance: string;
  /** Where the walk starts, ends or turns back. */
  end: boolean;
  /** A closure notice names this place. */
  closed: boolean;
  note: string | null;
}

/** "5.6 km", or "12 km" when the decimal is zero. */
export function formatKm(km: number): string {
  return `${Number(km.toFixed(1))} km`;
}

/**
 * One sentence: how long the walk is and where it takes you. With showKm
 * false (a trace we can't stand behind, see panelLengths), it leaves the
 * length out.
 */
export function walkSummary(route: RouteSummary, showKm = true): string {
  const first = route.stops[0]?.name;
  const last = route.stops[route.stops.length - 1]?.name;
  const km = showKm ? `${formatKm(route.km)} ` : '';
  const say = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
  if (route.shape === 'loop') return say(first ? `${km}loop from ${first}, back to where you start.` : `${km}loop.`);
  if (route.shape === 'out-and-back') return say(last ? `${km}there and back, turning at ${last}.` : `${km}there and back.`);
  if (!last) return say(`${km}one way.`);
  // The length is end to end, so say which end when our start is part-way along.
  return say(startIndex(route) > 0 ? `${km}one way from ${first} to ${last}.` : `${km}one way to ${last}.`);
}

/** How far is left once you're at the start: "5.6 km to Kent Ridge Park". Without showKm, only where to. */
export function walkAhead(route: RouteSummary | null, showKm = true): string {
  if (!route) return 'Follow the trail signs on the ground';
  const last = route.stops[route.stops.length - 1];
  if (route.shape === 'one-way' && last) {
    return showKm ? `${formatKm(last.km - route.stops[startIndex(route)].km)} to ${last.name}` : `On to ${last.name}`;
  }
  if (route.shape === 'loop') return showKm ? `${formatKm(route.km)} loop` : 'A loop, back to here';
  return showKm ? `${formatKm(route.km)} there and back` : 'There and back';
}

/** The walk's stops in order. A loop ends with its first stop again. */
export function walkStops(route: RouteSummary, closures: { what: string }[] = [], showKm = true): WalkStop[] {
  const lastIndex = route.stops.length - 1;
  const start = startIndex(route);
  const stops = route.stops.map((stop, i): WalkStop => {
    const turn = route.shape === 'out-and-back' && i === lastIndex && i > 0;
    return {
      name: stop.name,
      distance: i === start ? 'Start' : showKm ? formatKm(Math.abs(stop.km - route.stops[start].km)) : '',
      end: i === 0 || i === start || (i === lastIndex && route.shape !== 'loop'),
      closed: closures.some(c => c.what.includes(stop.name)),
      note: turn ? 'Turn back here' : null,
    };
  });
  if (route.shape === 'loop' && stops.length > 0) {
    stops.push({ ...stops[0], distance: showKm ? formatKm(route.km) : '', note: 'Back where you started' });
  }
  return stops;
}

/** Phone locations drift, and a park's entrance is a wide place. */
const AT_START_KM = 0.3;

export function isAtStart(here: LatLng | null, start: LatLng | null): boolean {
  return here !== null && start !== null && haversineKm(here.lat, here.lng, start.lat, start.lng) <= AT_START_KM;
}
