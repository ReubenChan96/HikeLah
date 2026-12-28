import { describe, expect, it } from 'vitest';
import type { RouteCollection, RouteSummary } from '@/lib/buildRoutes';
import type { Position } from '@/lib/geo';
import { BIKE_ONLY } from '@/lib/trailLines';
import { shapeBounds, trailShape } from '@/lib/trailShape';
import type { TrailTrackCollection } from '@/lib/trailTracks';

const line = (...points: Position[]) => points;
const M = 1 / 111_000; // about a metre, in degrees

const tracks: TrailTrackCollection = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', properties: { trails: ['A', 'B'], type: 'Footpath' }, geometry: { type: 'MultiLineString', coordinates: [line([103.8, 1.3], [103.81, 1.31])] } },
    { type: 'Feature', properties: { trails: ['B'], type: BIKE_ONLY }, geometry: { type: 'MultiLineString', coordinates: [line([103.7, 1.2], [103.71, 1.21])] } },
  ],
};

const summary = { name: 'Walk', shape: 'one-way' as const, km: 1, bridgedMetres: 0, maxSnapMetres: 0, osm: false };
const routes: RouteCollection = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', properties: { kind: 'route', trail: 'A', id: 'a1' }, geometry: { type: 'LineString', coordinates: line([103.8, 1.3], [103.82, 1.32]) } },
    {
      type: 'Feature',
      properties: { kind: 'gap', trail: 'A', id: 'a1' },
      geometry: { type: 'MultiLineString', coordinates: [line([103.8, 1.3], [103.8 + 10 * M, 1.3]), line([103.81, 1.31], [103.81 + 80 * M, 1.31])] },
    },
    { type: 'Feature', properties: { kind: 'route', trail: 'A', id: 'a2' }, geometry: { type: 'LineString', coordinates: line([103.9, 1.4], [103.91, 1.41]) } },
  ],
  routes: [
    { ...summary, id: 'a1', trail: 'A', stops: [{ name: 'Start', at: [103.8, 1.3], km: 0 }, { name: 'End', at: [103.82, 1.32], km: 1 }] },
    { ...summary, id: 'a2', trail: 'A', stops: [] },
  ],
};

describe('trailShape', () => {
  it("uses a trail's first linked route, not every path in its park", () => {
    const shape = trailShape('A', tracks, routes)!;
    expect(shape.isRoute).toBe(true);
    expect(shape.lines).toEqual([line([103.8, 1.3], [103.82, 1.32])]);
    expect(shape.stops.map(s => s.name)).toEqual(['Start', 'End']);
    expect(shape.osm).toBe(false);
  });

  it('carries the OpenStreetMap flag, so the map shows its credit', () => {
    const osmRoutes = { ...routes, routes: routes.routes.map(r => ({ ...r, osm: r.id === 'a1' })) };
    expect(trailShape('A', tracks, osmRoutes)!.osm).toBe(true);
  });

  it('says where the walk starts, finishes or turns back', () => {
    const tags = (walk: RouteSummary['shape']) =>
      trailShape('A', tracks, { ...routes, routes: [{ ...routes.routes[0], shape: walk }] })!.stops.map(s => s.tag);
    expect(tags('one-way')).toEqual(['Start', 'Finish']);
    expect(tags('out-and-back')).toEqual(['Start', 'Turn back']);
    expect(tags('loop')).toEqual(['Start', null]);
  });

  it('marks holes you would notice and skips kerb-sized ones', () => {
    expect(trailShape('A', tracks, routes)!.gaps).toHaveLength(1);
  });

  it("falls back to the park's paths, leaving out bike-only ones", () => {
    const shape = trailShape('B', tracks, routes)!;
    expect(shape.isRoute).toBe(false);
    expect(shape.lines).toHaveLength(1);
    expect(shapeBounds(shape)).toEqual({ south: 1.3, west: 103.8, north: 1.31, east: 103.81 });
  });

  it('is null for a trail with no lines, or before the files load', () => {
    expect(trailShape('C', tracks, routes)).toBeNull();
    expect(trailShape('A', null, null)).toBeNull();
  });
});
