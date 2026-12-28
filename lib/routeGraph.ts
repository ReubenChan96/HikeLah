import type { Position } from '@/lib/geo';
import { linesOf, type TrackCollection } from '@/lib/trailTracks';
import { BIKE_ONLY, displayType } from '@/lib/trailLines';

// Turns the NParks Tracks lines into one walkable network, so a route can be
// traced along real paths from stop to stop.
//
// The dataset is drawn park by park, and its pieces rarely share a point
// where they meet: a path that ends at another path usually stops a metre or
// two short, and a park connector that crosses a road stops at the kerb on
// each side. Read as-is, its 900 km of lines fall into 4,000+ separate
// pieces. Two repairs join them up:
//   - joins: a loose end within JOIN_METRES of another line is connected to
//     the nearest point on that line (a T-junction the drawing missed)
//   - bridges: a loose end within BRIDGE_METRES of a separate piece of the
//     network is connected to it in a straight line (a road crossing, a
//     gate, a bit nobody drew). Bridges cost more than paths so routes only
//     use them when they have to, and routes report how much they used.

const METRES_PER_DEGREE = 111_320;
export const JOIN_METRES = 10;
export const BRIDGE_METRES = 40;
/** A metre of bridge costs this much more than a metre of mapped path. */
export const BRIDGE_PENALTY = 3;
// Where two loose ends point at each other across a longer gap (a stretch
// of path missing from the drawing, often along a reservoir or a coast),
// they are linked up to this far, at a higher cost. Both ends must point
// along the link, within about 35 degrees, so it continues a path rather
// than cutting across water or a road.
export const LONG_BRIDGE_METRES = 250;
export const LONG_BRIDGE_PENALTY = 6;

// Walkers prefer footpaths and boardwalks; routes take a service road or a
// cycle track when it's the way through, not to save a few metres.
// Paths NParks closes to walkers (mostly mountain-bike trails) cost the same
// as a bridge, so a route only uses one where nothing else gets through.
// The gap fillers below come from other datasets (routeNetwork): a park
// connector costs the same as a footpath, and a cycling path beside a road
// costs a little more, so a route keeps to parks and park connectors where
// it can and follows the road only to get between them.
export const PARK_CONNECTOR = 'Park connector';
export const ROADSIDE_CYCLING_PATH = 'Cycling path beside a road';
// Paths inside the small parks no open government dataset maps, from
// OpenStreetMap (public/data/osm-park-paths.geojson, docs/opendata.md).
export const OSM_PATH = 'OpenStreetMap path';
// Streets from OpenStreetMap across a route's gaps (scripts/osm/parks.mjs
// OSM_LINKS): a walker can use their pavements, but a footpath is better.
export const OSM_STREET = 'OpenStreetMap street';
// The pavement of a main road: the way across only where nothing quieter is.
export const OSM_MAIN_ROAD = 'OpenStreetMap main road';
const STREET_HIGHWAYS = new Set(['living_street', 'residential', 'service', 'unclassified', 'tertiary', 'secondary']);
const TYPE_COST: Record<string, number> = {
  'Service Track/Road': 1.25,
  'Cycle Track': 1.1,
  [ROADSIDE_CYCLING_PATH]: 1.4,
  [OSM_STREET]: 1.5,
  [OSM_MAIN_ROAD]: 2,
  [BIKE_ONLY]: BRIDGE_PENALTY,
};

interface LineCollection {
  features: { properties?: unknown; geometry: TrackCollection['features'][number]['geometry'] }[];
}

/**
 * The network routes are traced on: the NParks Tracks lines, plus the Park
 * Connector Loop lines (connectors the Tracks file leaves out) and LTA's
 * Cycling Path Network (the paths beside roads that link one connector to
 * the next). `osm` adds OpenStreetMap's paths for the small parks (routes
 * marked `network: 'osm'`). Only the Tracks lines are drawn as paths on the map.
 */
export function routeNetwork(
  tracks: TrackCollection,
  loops?: LineCollection | null,
  cycling?: LineCollection | null,
  osm?: LineCollection | null,
): TrackCollection {
  const tagged = (collection: LineCollection | null | undefined, type: string) =>
    (collection?.features ?? []).map(f => ({ type: 'Feature' as const, properties: { type, walk: true }, geometry: f.geometry }));
  return {
    ...tracks,
    features: [
      ...tracks.features,
      ...tagged(loops, PARK_CONNECTOR),
      ...tagged(cycling, ROADSIDE_CYCLING_PATH),
      ...osmLines(osm),
    ],
  } as TrackCollection;
}

// A metre under a roof (a covered walkway, an underpass) counts for this
// much of an open one, the cheapest any metre gets (shortestPath's guess
// relies on that), so a route takes shelter that adds up to a quarter
// more walking on that stretch, and no more.
export const SHELTER_COST = 0.8;
// Steps count this much more, so a route goes round them where a step-free
// way is no more than this many times as long: prams and wheelchairs can't
// use steps.
export const STEPS_COST = 3;

interface OsmProperties {
  highway?: string;
  covered?: boolean | null;
  tunnel?: boolean | null;
}

/** OpenStreetMap's lines: paths at a path's cost, streets at a street's, cheaper under a roof and dearer up steps. */
function osmLines(osm: LineCollection | null | undefined) {
  return (osm?.features ?? []).map(f => {
    const { highway = '', covered, tunnel } = (f.properties ?? {}) as OsmProperties;
    const type = highway === 'primary' ? OSM_MAIN_ROAD : STREET_HIGHWAYS.has(highway) ? OSM_STREET : OSM_PATH;
    const routeCost = (TYPE_COST[type] ?? 1) * (covered || tunnel ? SHELTER_COST : 1) * (highway === 'steps' ? STEPS_COST : 1);
    return { type: 'Feature' as const, properties: { type, walk: true, routeCost }, geometry: f.geometry };
  });
}

export interface Edge {
  a: number;
  b: number;
  /** Length in metres. */
  length: number;
  /** What the router minimises: length times the path type's cost. */
  cost: number;
  bridge: boolean;
}

export interface Graph {
  nodes: Position[];
  edges: Edge[];
  /** Edge ids touching each node. */
  adjacent: number[][];
  /** Connected piece of the network each node is in. */
  component: number[];
  /** Total mapped length (metres) of each connected piece. */
  componentLength: number[];
}

/** Metres between two [lng, lat] points (flat-earth, fine at Singapore's size). */
export function metres(a: Position, b: Position): number {
  return Math.hypot((a[0] - b[0]) * METRES_PER_DEGREE, (a[1] - b[1]) * METRES_PER_DEGREE);
}

const keyOf = ([lng, lat]: Position) => `${lng.toFixed(5)},${lat.toFixed(5)}`;

class Grid<T> {
  private cells = new Map<string, T[]>();
  private size: number;
  constructor(size: number) {
    this.size = size;
  }
  private cell(x: number, y: number) {
    return `${Math.floor(x / this.size)}:${Math.floor(y / this.size)}`;
  }
  add([x, y]: Position, item: T) {
    const key = this.cell(x, y);
    const list = this.cells.get(key);
    if (list) list.push(item);
    else this.cells.set(key, [item]);
  }
  addBox(a: Position, b: Position, item: T) {
    const [x0, x1] = [Math.min(a[0], b[0]), Math.max(a[0], b[0])];
    const [y0, y1] = [Math.min(a[1], b[1]), Math.max(a[1], b[1])];
    for (let x = Math.floor(x0 / this.size); x <= Math.floor(x1 / this.size); x++) {
      for (let y = Math.floor(y0 / this.size); y <= Math.floor(y1 / this.size); y++) {
        const key = `${x}:${y}`;
        const list = this.cells.get(key);
        if (list) list.push(item);
        else this.cells.set(key, [item]);
      }
    }
  }
  near([x, y]: Position): T[] {
    const cx = Math.floor(x / this.size);
    const cy = Math.floor(y / this.size);
    const found: T[] = [];
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) found.push(...(this.cells.get(`${cx + dx}:${cy + dy}`) ?? []));
    }
    return found;
  }
}

/** Where on segment a-b the point p is closest: t in 0..1 and the distance in metres. */
function project(p: Position, a: Position, b: Position): { t: number; distance: number; at: Position } {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2));
  const at: Position = [a[0] + t * dx, a[1] + t * dy];
  return { t, distance: metres(p, at), at };
}

class MinHeap {
  private items: [number, number][] = [];
  get size() {
    return this.items.length;
  }
  push(item: [number, number]) {
    const items = this.items;
    items.push(item);
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (items[parent][0] <= items[i][0]) break;
      [items[parent], items[i]] = [items[i], items[parent]];
      i = parent;
    }
  }
  pop(): [number, number] {
    const items = this.items;
    const top = items[0];
    const last = items.pop()!;
    if (items.length) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < items.length && items[l][0] < items[m][0]) m = l;
        if (r < items.length && items[r][0] < items[m][0]) m = r;
        if (m === i) break;
        [items[m], items[i]] = [items[i], items[m]];
        i = m;
      }
    }
    return top;
  }
}

class UnionFind {
  private parent: number[] = [];
  add() {
    this.parent.push(this.parent.length);
  }
  find(i: number): number {
    while (this.parent[i] !== i) {
      this.parent[i] = this.parent[this.parent[i]];
      i = this.parent[i];
    }
    return i;
  }
  union(a: number, b: number) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent[ra] = rb;
  }
}

export interface GraphOptions {
  joinMetres?: number;
  bridgeMetres?: number;
  longBridgeMetres?: number;
}

export function buildGraph(collection: TrackCollection, options: GraphOptions = {}): Graph {
  const joinMetres = options.joinMetres ?? JOIN_METRES;
  const bridgeMetres = options.bridgeMetres ?? BRIDGE_METRES;
  const longBridgeMetres = options.longBridgeMetres ?? LONG_BRIDGE_METRES;
  // Grid cells must be at least as big as the furthest search.
  const cellDegrees = Math.max(joinMetres, bridgeMetres) / METRES_PER_DEGREE;

  const nodes: Position[] = [];
  const nodeIds = new Map<string, number>();
  const nodeOf = (p: Position): number => {
    const key = keyOf(p);
    let id = nodeIds.get(key);
    if (id === undefined) {
      id = nodes.length;
      nodes.push([Number(p[0].toFixed(5)), Number(p[1].toFixed(5))]);
      nodeIds.set(key, id);
    }
    return id;
  };

  // 1. Every piece of every line, once.
  interface Segment {
    a: number;
    b: number;
    factor: number;
  }
  const segments: Segment[] = [];
  const seen = new Set<string>();
  for (const feature of collection.features) {
    const own = (feature.properties as { routeCost?: unknown } | null)?.routeCost;
    const factor = typeof own === 'number' ? own : (TYPE_COST[displayType(feature.properties)] ?? 1);
    for (const line of linesOf(feature.geometry)) {
      for (let i = 1; i < line.length; i++) {
        const a = nodeOf(line[i - 1]);
        const b = nodeOf(line[i]);
        if (a === b) continue;
        const key = a < b ? `${a}-${b}` : `${b}-${a}`;
        if (seen.has(key)) continue;
        seen.add(key);
        segments.push({ a, b, factor });
      }
    }
  }

  const degree = new Array<number>(nodes.length).fill(0);
  for (const s of segments) {
    degree[s.a]++;
    degree[s.b]++;
  }

  // 2. Joins: loose ends that stop just short of another line.
  const segmentGrid = new Grid<number>(cellDegrees);
  segments.forEach((s, i) => segmentGrid.addBox(nodes[s.a], nodes[s.b], i));
  const splits = new Map<number, { t: number; node: number }[]>();
  const joins: [number, number][] = [];
  for (let n = 0; n < nodes.length; n++) {
    if (degree[n] !== 1) continue;
    const p = nodes[n];
    let best: { segment: number; t: number; distance: number; at: Position } | null = null;
    for (const i of new Set(segmentGrid.near(p))) {
      const s = segments[i];
      if (s.a === n || s.b === n) continue;
      const hit = project(p, nodes[s.a], nodes[s.b]);
      if (hit.distance <= joinMetres && (!best || hit.distance < best.distance)) best = { segment: i, ...hit };
    }
    if (!best) continue;
    const s = segments[best.segment];
    // Close to one end of that line: join to the end rather than split it.
    const lengthM = metres(nodes[s.a], nodes[s.b]);
    let target: number;
    if (best.t * lengthM < 1) target = s.a;
    else if ((1 - best.t) * lengthM < 1) target = s.b;
    else {
      target = nodeOf(best.at);
      const list = splits.get(best.segment) ?? [];
      list.push({ t: best.t, node: target });
      splits.set(best.segment, list);
    }
    if (target !== n) joins.push([n, target]);
  }

  const edges: Edge[] = [];
  const addEdge = (a: number, b: number, factor: number, bridge: boolean) => {
    if (a === b) return;
    const length = metres(nodes[a], nodes[b]);
    edges.push({ a, b, length, cost: length * factor, bridge });
  };
  segments.forEach((s, i) => {
    const cuts = splits.get(i);
    if (!cuts) return addEdge(s.a, s.b, s.factor, false);
    const chain = [s.a, ...cuts.sort((x, y) => x.t - y.t).map(c => c.node), s.b];
    for (let j = 1; j < chain.length; j++) addEdge(chain[j - 1], chain[j], s.factor, false);
  });
  for (const [a, b] of joins) addEdge(a, b, 1, false);

  // 3. Bridges. A loose end gets a straight link to the nearest point that
  // the network can't reach within a short walk: a separate piece across a
  // road, or a path in the same piece that's only joined up kilometres away.
  const near: number[][] = nodes.map(() => []);
  for (const [i, e] of edges.entries()) {
    near[e.a].push(i);
    near[e.b].push(i);
  }
  const walkWithin = (from: number, limit: number): Map<number, number> => {
    const dist = new Map<number, number>([[from, 0]]);
    const queue = new MinHeap();
    queue.push([0, from]);
    while (queue.size) {
      const [d, n] = queue.pop();
      if (d > (dist.get(n) ?? Infinity)) continue;
      for (const id of near[n]) {
        const e = edges[id];
        const m = e.a === n ? e.b : e.a;
        const next = d + e.length;
        if (next <= limit && next < (dist.get(m) ?? Infinity)) {
          dist.set(m, next);
          queue.push([next, m]);
        }
      }
    }
    return dist;
  };
  const nodeGrid = new Grid<number>(cellDegrees);
  nodes.forEach((p, i) => nodeGrid.add(p, i));
  const looseEnds = nodes.map((_, i) => i).filter(i => near[i].length === 1);
  const endGrid = new Grid<number>(longBridgeMetres / METRES_PER_DEGREE);
  for (const n of looseEnds) endGrid.add(nodes[n], n);
  // Unit direction a loose end points in: from its only neighbour out to it.
  const heading = (n: number): Position => {
    const e = edges[near[n][0]];
    const from = nodes[e.a === n ? e.b : e.a];
    const dx = nodes[n][0] - from[0];
    const dy = nodes[n][1] - from[1];
    const length = Math.hypot(dx, dy) || 1;
    return [dx / length, dy / length];
  };
  const facing = (n: number, m: number): boolean => {
    const dx = nodes[m][0] - nodes[n][0];
    const dy = nodes[m][1] - nodes[n][1];
    const length = Math.hypot(dx, dy) || 1;
    const [hx, hy] = heading(n);
    const [kx, ky] = heading(m);
    return (hx * dx + hy * dy) / length > 0.82 && -(kx * dx + ky * dy) / length > 0.82;
  };
  const candidates: { a: number; b: number; distance: number; penalty: number }[] = [];
  for (const n of looseEnds) {
    const walked = walkWithin(n, longBridgeMetres * 3 + 30);
    const unreachable = (m: number, distance: number) => (walked.get(m) ?? Infinity) > distance * 3 + 30;
    // One short link to any point, and one long link to another loose end.
    const nearest = (pool: number[], limit: number) => {
      let best: { b: number; distance: number } | null = null;
      for (const m of pool) {
        if (m === n) continue;
        const distance = metres(nodes[n], nodes[m]);
        if (distance > limit || (best && distance >= best.distance) || !unreachable(m, distance)) continue;
        best = { b: m, distance };
      }
      return best;
    };
    const short = nearest(nodeGrid.near(nodes[n]), bridgeMetres);
    if (short) candidates.push({ a: n, ...short, penalty: BRIDGE_PENALTY });
    const long = nearest(endGrid.near(nodes[n]).filter(m => facing(n, m)), longBridgeMetres);
    if (long && long.distance > bridgeMetres) candidates.push({ a: n, ...long, penalty: LONG_BRIDGE_PENALTY });
  }
  candidates.sort((x, y) => x.distance - y.distance);
  const bridged = new Set<string>();
  for (const c of candidates) {
    const key = c.a < c.b ? `${c.a}-${c.b}` : `${c.b}-${c.a}`;
    if (bridged.has(key)) continue;
    bridged.add(key);
    addEdge(c.a, c.b, c.penalty, true);
  }

  const unions = new UnionFind();
  nodes.forEach(() => unions.add());
  for (const e of edges) unions.union(e.a, e.b);

  const adjacent: number[][] = nodes.map(() => []);
  edges.forEach((e, i) => {
    adjacent[e.a].push(i);
    adjacent[e.b].push(i);
  });
  const rootIndex = new Map<number, number>();
  const component = nodes.map((_, i) => {
    const root = unions.find(i);
    let index = rootIndex.get(root);
    if (index === undefined) rootIndex.set(root, (index = rootIndex.size));
    return index;
  });
  const componentLength = new Array<number>(rootIndex.size).fill(0);
  for (const e of edges) if (!e.bridge) componentLength[component[e.a]] += e.length;

  return { nodes, edges, adjacent, component, componentLength };
}

// Stops snap to a node on a piece of network at least this long, so a stop
// never lands on a stray 20 m scrap of path next to the real one.
const MIN_SNAP_PIECE_METRES = 300;

/** The network node nearest `p`, and how far away it is in metres. */
export function snap(graph: Graph, p: Position, minPiece = MIN_SNAP_PIECE_METRES): { node: number; distance: number } {
  let best = { node: -1, distance: Infinity };
  graph.nodes.forEach((q, i) => {
    if (graph.componentLength[graph.component[i]] < minPiece) return;
    const distance = metres(p, q);
    if (distance < best.distance) best = { node: i, distance };
  });
  return best;
}

export interface Path {
  nodes: number[];
  edges: number[];
}

/** Cheapest way from one node to another along the network (A*), or null. */
export function shortestPath(graph: Graph, from: number, to: number, avoid: ReadonlySet<number> = new Set()): Path | null {
  if (from === to) return { nodes: [from], edges: [] };
  const target = graph.nodes[to];
  const best = new Map<number, number>([[from, 0]]);
  const via = new Map<number, number>();
  const heap = new MinHeap();
  // The guess must never be more than the real cost, so it counts every
  // metre at the cheapest rate any metre can have (under cover).
  const guess = (n: number) => metres(graph.nodes[n], target) * SHELTER_COST;
  heap.push([guess(from), from]);
  const done = new Set<number>();
  while (heap.size) {
    const [, n] = heap.pop();
    if (done.has(n)) continue;
    done.add(n);
    if (n === to) break;
    const cost = best.get(n)!;
    for (const id of graph.adjacent[n]) {
      if (avoid.has(id)) continue;
      const e = graph.edges[id];
      const m = e.a === n ? e.b : e.a;
      const next = cost + e.cost;
      if (next < (best.get(m) ?? Infinity)) {
        best.set(m, next);
        via.set(m, id);
        heap.push([next + guess(m), m]);
      }
    }
  }
  if (!via.has(to)) return null;
  const nodes = [to];
  const edges: number[] = [];
  for (let n = to; n !== from; ) {
    const id = via.get(n)!;
    edges.push(id);
    const e = graph.edges[id];
    n = e.a === n ? e.b : e.a;
    nodes.push(n);
  }
  return { nodes: nodes.reverse(), edges: edges.reverse() };
}
