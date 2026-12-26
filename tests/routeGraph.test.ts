import { describe, expect, it } from 'vitest';
import type { Position } from '@/lib/geo';
import { buildGraph, metres, shortestPath, snap } from '@/lib/routeGraph';
import { legPath } from '@/lib/buildRoutes';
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
