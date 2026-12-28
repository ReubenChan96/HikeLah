import { boundsOf, type Bounds, type Position } from '@/lib/geo';
import { routesByTrail, startIndex, type RouteCollection, type RouteSummary } from '@/lib/buildRoutes';
import { BIKE_ONLY } from '@/lib/trailLines';
import type { TrailTrackCollection } from '@/lib/trailTracks';
import { haversineKm } from '@/lib/weather';

/** What to draw for one trail: its linked route if it has one, or else its park's paths. */
export interface TrailShape {
  isRoute: boolean;
  lines: Position[][];
  /** Straight links where the map data has a hole big enough to see. */
  gaps: Position[][];
  /** A route's named stops, in walking order. */
  stops: ShapeStop[];
  /** Drawn partly from OpenStreetMap, so the map must say "© OpenStreetMap contributors". */
  osm: boolean;
}

export interface ShapeStop {
  name: string;
  at: Position;
  /** Words on the map where the walk starts, finishes or turns back. A loop only starts: the panel says it ends there too. */
  tag: 'Start' | 'Finish' | 'Turn back' | null;
}

function stopTag(shape: RouteSummary['shape'], index: number, count: number, start: number): ShapeStop['tag'] {
  if (index === start) return 'Start';
  // A trail you start partway along can be walked to either end.
  if ((index > 0 && index < count - 1) || shape === 'loop') return null;
  return shape === 'out-and-back' ? 'Turn back' : 'Finish';
}

// Shorter holes are paths that stop at a kerb: marking them would only add specks.
const MIN_GAP_KM = 0.03;

function lineKm(line: Position[]): number {
  let km = 0;
  for (let i = 1; i < line.length; i++) km += haversineKm(line[i - 1][1], line[i - 1][0], line[i][1], line[i][0]);
  return km;
}

/** Null when we have no lines for the trail, so it shows as a pin only. */
export function trailShape(
  trail: string,
  tracks: TrailTrackCollection | null,
  routes: RouteCollection | null,
): TrailShape | null {
  const route = routes ? routesByTrail(routes.routes)[trail] : undefined;
  if (route && routes) {
    const shape: TrailShape = {
      isRoute: true,
      lines: [],
      gaps: [],
      osm: route.osm,
      stops: route.stops.map(({ name, at }, i) => ({ name, at, tag: stopTag(route.shape, i, route.stops.length, startIndex(route)) })),
    };
    for (const { properties, geometry } of routes.features) {
      if (properties.trail !== trail || properties.id !== route.id) continue;
      if (geometry.type === 'LineString') shape.lines.push(geometry.coordinates);
      if (geometry.type === 'MultiLineString') {
        shape.gaps.push(...geometry.coordinates.filter(line => lineKm(line) >= MIN_GAP_KM));
      }
    }
    return shape;
  }
  // Paths NParks closes to walkers keep their own look, even inside the park.
  const lines = (tracks?.features ?? [])
    .filter(f => f.properties.trails.includes(trail) && f.properties.type !== BIKE_ONLY)
    .flatMap(f => f.geometry.coordinates);
  return lines.length > 0 ? { isRoute: false, lines, gaps: [], stops: [], osm: false } : null;
}

export function shapeBounds(shape: TrailShape): Bounds | null {
  return boundsOf(shape.lines.flat());
}

/**
 * Every line we have for a trail, for telling whether someone is on it. Wider
 * than what the map draws: it adds the park's own paths, because a trail can
 * have several walks and the map shows one (mapRoutes in lib/routes.ts).
 */
export function knownLines(trail: string, tracks: TrailTrackCollection | null, routes: RouteCollection | null): Position[][] {
  return [
    ...(tracks?.features ?? []).filter(f => f.properties.trails.includes(trail)).flatMap(f => f.geometry.coordinates),
    ...(routes?.features ?? []).flatMap(({ properties, geometry }) =>
      properties.trail === trail && geometry.type === 'LineString' ? [geometry.coordinates] : [],
    ),
  ];
}
