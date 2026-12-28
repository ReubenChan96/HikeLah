import { dropRepeats, roundPosition, simplifyLine, type Position } from '@/lib/geo';
import { LONG_BRIDGE_PENALTY, metres as distance, shortestPath, snap, type Graph } from '@/lib/routeGraph';
import type { RouteDefinition } from '@/lib/routes';

// Traces each route in lib/routes.ts along the path network, stop to stop,
// so it comes out as one continuous line with a distance, rather than every
// path in a park. Runs at build time from the NParks Tracks file, so a data
// refresh rebuilds the routes on the new paths.

export interface BuiltStop {
  name: string;
  at: Position;
  /** Distance along the route, km. */
  km: number;
  /** The trail's main start, when that isn't the first stop. */
  start?: true;
}

export interface BuiltRoute {
  id: string;
  trail: string;
  name: string;
  shape: RouteDefinition['shape'];
  /** Whole route, km (an out-and-back counts both ways). */
  km: number;
  /** Metres of the route that are straight links over gaps in the map data. */
  bridgedMetres: number;
  /** The straight links over gaps, so the map can draw them differently. */
  gaps: [Position, Position][];
  /** Furthest any stop was from the path network, metres. */
  maxSnapMetres: number;
  stops: BuiltStop[];
  coordinates: Position[];
  /** Traced partly on OpenStreetMap's paths, so wherever it's drawn must credit OpenStreetMap. */
  osm: boolean;
}

/** What the explore page needs to show a route beside its trail. */
export type RouteSummary = Omit<BuiltRoute, 'coordinates' | 'gaps'>;

/** Which stop is the trail's main start: the first, unless another says so. */
export function startIndex(route: Pick<RouteSummary, 'stops'>): number {
  return Math.max(0, route.stops.findIndex(stop => stop.start));
}

type RouteFeature =
  | { type: 'Feature'; properties: { kind: 'route'; trail: string; id: string }; geometry: { type: 'LineString'; coordinates: Position[] } }
  | { type: 'Feature'; properties: { kind: 'gap'; trail: string; id: string }; geometry: { type: 'MultiLineString'; coordinates: Position[][] } }
  | { type: 'Feature'; properties: { kind: 'stop'; trail: string; id: string; name: string; km: number }; geometry: { type: 'Point'; coordinates: Position } };

/**
 * Routes for the map, as GeoJSON: each route's line, its gaps (straight
 * links where the map data has a hole) and its named stops, all tagged with
 * the trail; plus a summary per route for the trail panel.
 */
export interface RouteCollection {
  type: 'FeatureCollection';
  features: RouteFeature[];
  routes: RouteSummary[];
}

// About 2 m: keeps every bend a walker would notice.
const ROUTE_TOLERANCE = 0.00002;

export function buildRoute(graph: Graph, route: RouteDefinition): BuiltRoute {
  const points = route.shape === 'loop' ? [...route.stops, route.stops[0]] : route.stops;
  const snaps = points.map(stop => snap(graph, stop.at));
  const nodes: number[] = [snaps[0].node];
  let metres = 0;
  let bridgedMetres = 0;
  const gaps: [Position, Position][] = [];
  const stopMetres: number[] = [0];
  const walk = (path: { nodes: number[]; edges: number[] }) => {
    for (const id of path.edges) {
      const edge = graph.edges[id];
      metres += edge.length;
      if (edge.bridge) {
        bridgedMetres += edge.length;
        gaps.push([graph.nodes[edge.a], graph.nodes[edge.b]]);
      }
    }
    nodes.push(...path.nodes.slice(1));
  };
  for (let i = 1; i < snaps.length; i++) {
    if (points[i].link === 'suggested') {
      const [a, b] = [snaps[i - 1].node, snaps[i].node];
      const length = distance(graph.nodes[a], graph.nodes[b]);
      metres += length;
      bridgedMetres += length;
      gaps.push([graph.nodes[a], graph.nodes[b]]);
      if (b !== a) nodes.push(b);
      stopMetres.push(metres);
      continue;
    }
    const leg = legPath(graph, snaps[i - 1].node, snaps[i].node);
    walk(leg.before);
    if (leg.gap) {
      const [a, b] = leg.gap;
      const length = distance(graph.nodes[a], graph.nodes[b]);
      metres += length;
      bridgedMetres += length;
      gaps.push([graph.nodes[a], graph.nodes[b]]);
      nodes.push(b);
      walk(leg.after!);
    }
    stopMetres.push(metres);
  }
  let line = nodes.map(n => graph.nodes[n]);
  if (route.shape === 'out-and-back') {
    // Walked back the same way: the line is drawn once, the distance doubles.
    metres *= 2;
    bridgedMetres *= 2;
  }
  line = dropRepeats(simplifyLine(line, ROUTE_TOLERANCE).map(p => roundPosition(p)));

  const stops: BuiltStop[] = [];
  route.stops.forEach((stop, i) => {
    if (!stop.name) return;
    const built: BuiltStop = { name: stop.name, at: graph.nodes[snaps[i].node], km: round(stopMetres[i] / 1000) };
    stops.push(stop.start ? { ...built, start: true } : built);
  });
  return {
    id: route.id,
    trail: route.trail,
    name: route.name,
    shape: route.shape,
    km: round(metres / 1000),
    bridgedMetres: Math.round(bridgedMetres),
    gaps,
    maxSnapMetres: Math.round(Math.max(...snaps.map(s => s.distance))),
    stops,
    coordinates: line,
    osm: route.network === 'osm',
  };
}

type Leg = { before: Path; gap?: [number, number]; after?: Path };
type Path = { nodes: number[]; edges: number[] };

function pathMetres(graph: Graph, path: Path): number {
  return path.edges.reduce((sum, id) => sum + graph.edges[id].cost, 0);
}

/** The node of `component` nearest to `p`. */
function nearestIn(graph: Graph, component: number, p: Position): number {
  let best = -1;
  let bestDistance = Infinity;
  graph.nodes.forEach((q, i) => {
    if (graph.component[i] !== component) return;
    const d = distance(p, q);
    if (d < bestDistance) [best, bestDistance] = [i, d];
  });
  return best;
}

/**
 * The way from one stop to the next. Where the map data has a hole between
 * them (no path at all, or only a long way round), the leg walks as close
 * as the data goes, crosses the hole in a straight line, and carries on. A
 * metre of hole costs as much as LONG_BRIDGE_PENALTY metres of path, so a
 * real path wins unless it's a big detour.
 */
export function legPath(graph: Graph, from: number, to: number): Leg {
  const direct = shortestPath(graph, from, to);
  const viaGap = (): Leg | null => {
    const near = nearestIn(graph, graph.component[from], graph.nodes[to]);
    const far = nearestIn(graph, graph.component[to], graph.nodes[near]);
    if (graph.component[from] === graph.component[to] && near === far) return null;
    const before = shortestPath(graph, from, near);
    const after = shortestPath(graph, far, to);
    return before && after ? { before, gap: [near, far], after } : null;
  };
  if (direct) {
    const straight = distance(graph.nodes[from], graph.nodes[to]);
    // Only look for a hole to cross when the path is a long way round.
    if (pathMetres(graph, direct) <= straight * 3 + 500) return { before: direct };
  }
  const gap = viaGap();
  if (!direct && !gap) throw new Error('no way between stops');
  if (!gap) return { before: direct! };
  const gapCost =
    pathMetres(graph, gap.before) +
    pathMetres(graph, gap.after!) +
    distance(graph.nodes[gap.gap![0]], graph.nodes[gap.gap![1]]) * LONG_BRIDGE_PENALTY;
  return direct && pathMetres(graph, direct) <= gapCost ? { before: direct } : gap;
}

const round = (km: number) => Math.round(km * 100) / 100;

/** The network a route is traced on (RouteDefinition.network). */
export function networkFor<G>(route: RouteDefinition, graph: G, connectorGraph: G = graph, osmGraph: G = connectorGraph): G {
  if (route.network === 'osm') return osmGraph;
  return route.network === 'connectors' ? connectorGraph : graph;
}

export function buildRoutes(graph: Graph, routes: RouteDefinition[], connectorGraph: Graph = graph, osmGraph: Graph = connectorGraph): RouteCollection {
  const features: RouteFeature[] = [];
  const summaries: RouteSummary[] = [];
  for (const definition of routes) {
    const network = networkFor(definition, graph, connectorGraph, osmGraph);
    const { coordinates, gaps, ...summary } = buildRoute(network, definition);
    const tag = { trail: summary.trail, id: summary.id };
    features.push({ type: 'Feature', properties: { kind: 'route', ...tag }, geometry: { type: 'LineString', coordinates } });
    if (gaps.length) {
      features.push({ type: 'Feature', properties: { kind: 'gap', ...tag }, geometry: { type: 'MultiLineString', coordinates: gaps } });
    }
    for (const stop of summary.stops) {
      features.push({
        type: 'Feature',
        properties: { kind: 'stop', ...tag, name: stop.name, km: stop.km },
        geometry: { type: 'Point', coordinates: stop.at },
      });
    }
    summaries.push(summary);
  }
  return { type: 'FeatureCollection', features, routes: summaries };
}

/** The first route of each trail, keyed by trail name. */
export function routesByTrail(routes: RouteSummary[]): Record<string, RouteSummary> {
  const result: Record<string, RouteSummary> = {};
  for (const route of routes) result[route.trail] ??= route;
  return result;
}
