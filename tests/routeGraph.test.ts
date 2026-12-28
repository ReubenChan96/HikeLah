import { describe, expect, it } from 'vitest';
import type { Position } from '@/lib/geo';
import { buildGraph, metres, PARK_CONNECTOR, ROADSIDE_CYCLING_PATH, routeNetwork, shortestPath, snap } from '@/lib/routeGraph';
import { buildRoute, legPath } from '@/lib/buildRoutes';
import type { TrackCollection } from '@/lib/trailTracks';

// About 11 m per 0.0001 degree at Singapore's latitude.
const line = (...points: Position[]) => ({
  type: 'Feature' as const,
  properties: { park: 'Test', type: 'Footpath' },
  geometry: { type: 'LineString', coordinates: points },
});
const collection = (...features: ReturnType<typeof line>[]): TrackCollection => ({ type: 'FeatureCollection', features });

describe('buildGraph', () => {
  it('joins a path that stops just short of another (a missed T-junction)', () => {
    const graph = buildGraph(
      collection(
        line([103.8, 1.3], [103.802, 1.3]),
        // Ends 5.5 m below the first line's middle.
        line([103.801, 1.29995], [103.801, 1.299]),
      ),
    );
    expect(graph.componentLength).toHaveLength(1);
    expect(graph.edges.some(e => e.bridge)).toBe(false);
  });

  it('bridges a road crossing between two pieces, at a cost', () => {
    const graph = buildGraph(
      collection(
        line([103.8, 1.3], [103.801, 1.3]),
        // 22 m further on.
        line([103.8012, 1.3], [103.802, 1.3]),
      ),
    );
    expect(graph.componentLength).toHaveLength(1);
    const bridge = graph.edges.find(e => e.bridge)!;
    expect(bridge.length).toBeCloseTo(22, 0);
    expect(bridge.cost).toBeGreaterThan(bridge.length);
  });

  it('links two ends that face each other across a longer gap, but not ends side by side', () => {
    const facing = buildGraph(collection(line([103.8, 1.3], [103.801, 1.3]), line([103.8019, 1.3], [103.803, 1.3])));
    expect(facing.componentLength).toHaveLength(1);
    // Two parallel paths 100 m apart, ends level with each other: no link.
    const parallel = buildGraph(collection(line([103.8, 1.3], [103.801, 1.3]), line([103.8, 1.3009], [103.801, 1.3009])));
    expect(parallel.componentLength).toHaveLength(2);
  });

  it('leaves far-apart pieces separate', () => {
    const graph = buildGraph(collection(line([103.8, 1.3], [103.801, 1.3]), line([103.81, 1.31], [103.811, 1.31])));
    expect(graph.componentLength).toHaveLength(2);
  });
});

describe('shortestPath', () => {
  it('follows the paths between two points', () => {
    const graph = buildGraph(
      collection(line([103.8, 1.3], [103.801, 1.3], [103.801, 1.301]), line([103.801, 1.301], [103.802, 1.301])),
    );
    const from = snap(graph, [103.8, 1.3], 0).node;
    const to = snap(graph, [103.802, 1.301], 0).node;
    const path = shortestPath(graph, from, to)!;
    const length = path.edges.reduce((sum, id) => sum + graph.edges[id].length, 0);
    expect(length).toBeCloseTo(3 * metres([103.8, 1.3], [103.801, 1.3]), 0);
  });
});

describe('legPath', () => {
  it('crosses a hole in the data in a straight line when there is no path', () => {
    const graph = buildGraph(collection(line([103.8, 1.3], [103.801, 1.3]), line([103.81, 1.3], [103.811, 1.3])));
    const from = snap(graph, [103.8, 1.3], 0).node;
    const to = snap(graph, [103.811, 1.3], 0).node;
    const leg = legPath(graph, from, to);
    expect(leg.gap).toBeDefined();
    expect(graph.nodes[leg.gap![0]]).toEqual([103.801, 1.3]);
    expect(graph.nodes[leg.gap![1]]).toEqual([103.81, 1.3]);
  });
});

describe('routeNetwork', () => {
  it('adds park connector and cycling path lines as walkable paths', () => {
    const tracks = collection(line([103.8, 1.3], [103.801, 1.3]));
    const network = routeNetwork(tracks, collection(line([103.801, 1.3], [103.802, 1.3])), collection(line([103.802, 1.3], [103.803, 1.3])));
    expect(network.features.map(f => f.properties?.type)).toEqual(['Footpath', PARK_CONNECTOR, ROADSIDE_CYCLING_PATH]);
    const graph = buildGraph(network);
    const path = shortestPath(graph, snap(graph, [103.8, 1.3], 0).node, snap(graph, [103.803, 1.3], 0).node);
    expect(path).not.toBeNull();
  });

  it('prefers a park connector to a cycling path beside a road', () => {
    // Two ways from A to B the same length: one on a park connector, one on
    // a roadside cycling path.
    const tracks = collection(line([103.8, 1.3], [103.8, 1.3001]), line([103.81, 1.3], [103.81, 1.3001]));
    const loops = collection(line([103.8, 1.3], [103.805, 1.301], [103.81, 1.3]));
    const cycling = collection(line([103.8, 1.3], [103.805, 1.299], [103.81, 1.3]));
    const graph = buildGraph(routeNetwork(tracks, loops, cycling));
    const path = shortestPath(graph, snap(graph, [103.8, 1.3], 0).node, snap(graph, [103.81, 1.3], 0).node)!;
    expect(path.nodes.map(n => graph.nodes[n])).toContainEqual([103.805, 1.301]);
  });

  // Two OpenStreetMap ways from A to B: a straight one, and one bent out to
  // `bend` metres-ish, tagged as given. Returns whether the trace took the bend.
  const takesBend = (bend: number, tags: Record<string, unknown>) => {
    const osm = {
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', properties: { highway: 'footway' }, geometry: { type: 'LineString', coordinates: [[103.8, 1.3], [103.81, 1.3]] } },
        { type: 'Feature', properties: { highway: 'footway', ...tags }, geometry: { type: 'LineString', coordinates: [[103.8, 1.3], [103.805, 1.3 + bend], [103.81, 1.3]] } },
      ],
    };
    const graph = buildGraph(routeNetwork(collection(), null, null, osm as never));
    const path = shortestPath(graph, snap(graph, [103.8, 1.3], 0).node, snap(graph, [103.81, 1.3], 0).node)!;
    return path.nodes.some(n => graph.nodes[n][1] !== 1.3);
  };

  it('takes a covered walkway that adds a little walking, but not a lot', () => {
    // The bend adds about 10% at 0.0023 degrees, 20% at 0.0033 and 50% at 0.0056.
    expect(takesBend(0.0023, { covered: true })).toBe(true);
    expect(takesBend(0.0033, { covered: true })).toBe(true);
    expect(takesBend(0.0056, { covered: true })).toBe(false);
    expect(takesBend(0.0023, {})).toBe(false);
  });

  it('goes round steps when the step-free way is the shorter of the two in cost', () => {
    const osm = {
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', properties: { highway: 'steps' }, geometry: { type: 'LineString', coordinates: [[103.8, 1.3], [103.81, 1.3]] } },
        { type: 'Feature', properties: { highway: 'footway' }, geometry: { type: 'LineString', coordinates: [[103.8, 1.3], [103.805, 1.3056], [103.81, 1.3]] } },
      ],
    };
    const graph = buildGraph(routeNetwork(collection(), null, null, osm as never));
    const path = shortestPath(graph, snap(graph, [103.8, 1.3], 0).node, snap(graph, [103.81, 1.3], 0).node)!;
    expect(path.nodes.map(n => graph.nodes[n])).toContainEqual([103.805, 1.3056]);
  });

  it('still takes the steps when the step-free way is far longer', () => {
    const osm = {
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', properties: { highway: 'steps' }, geometry: { type: 'LineString', coordinates: [[103.8, 1.3], [103.81, 1.3]] } },
        { type: 'Feature', properties: { highway: 'footway' }, geometry: { type: 'LineString', coordinates: [[103.8, 1.3], [103.805, 1.316], [103.81, 1.3]] } },
      ],
    };
    const graph = buildGraph(routeNetwork(collection(), null, null, osm as never));
    const path = shortestPath(graph, snap(graph, [103.8, 1.3], 0).node, snap(graph, [103.81, 1.3], 0).node)!;
    expect(path.nodes.map(n => graph.nodes[n])).not.toContainEqual([103.805, 1.316]);
  });
});

describe('suggested links', () => {
  it('draws the leg to a stop marked suggested as a straight gap, not traced', () => {
    // Two paths of about 330 m, 220 m apart.
    const graph = buildGraph(collection(line([103.8, 1.3], [103.803, 1.3]), line([103.805, 1.3], [103.808, 1.3])));
    const built = buildRoute(graph, {
      id: 't', trail: 'Test', name: 'Test', shape: 'one-way',
      stops: [
        { name: 'A', at: [103.8, 1.3] },
        { at: [103.803, 1.3] },
        { at: [103.805, 1.3], link: 'suggested' },
        { name: 'B', at: [103.808, 1.3] },
      ],
    });
    expect(built.gaps).toEqual([[[103.803, 1.3], [103.805, 1.3]]]);
    expect(built.bridgedMetres).toBe(Math.round(metres([103.803, 1.3], [103.805, 1.3])));
    expect(built.km).toBeCloseTo(metres([103.8, 1.3], [103.808, 1.3]) / 1000, 2);
  });
});
