import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildGraph, routeNetwork } from '@/lib/routeGraph';
import { buildRoute } from '@/lib/buildRoutes';
import { ROUTES } from '@/lib/routes';
import { TRAIL_STARTS } from '@/lib/trailNavigation';
import type { TrackCollection } from '@/lib/trailTracks';

// Traces every route on the real NParks Tracks file, so a data refresh that
// breaks a route (a path removed, a park redrawn) fails here, not on the site.
const tracks = JSON.parse(
  readFileSync(path.join(process.cwd(), 'public', 'data', 'merged-NParks-tracks.geojson'), 'utf8'),
) as TrackCollection;
const graph = buildGraph(tracks);
const readData = (file: string) => JSON.parse(readFileSync(path.join(process.cwd(), 'public', 'data', file), 'utf8'));
const connectorGraph = buildGraph(routeNetwork(tracks, readData('park-connector-loops.geojson'), readData('cycling-paths.geojson')));

describe('routes', () => {
  it('have unique ids and belong to a trail we know', () => {
    expect(new Set(ROUTES.map(r => r.id)).size).toBe(ROUTES.length);
    for (const route of ROUTES) expect(Object.keys(TRAIL_STARTS)).toContain(route.trail);
  });

  describe.each(ROUTES.map(r => [r.id, r] as const))('%s', (_, route) => {
    const built = buildRoute(route.network === 'connectors' ? connectorGraph : graph, route);

    it('is one continuous line', () => {
      expect(built.coordinates.length).toBeGreaterThan(2);
      expect(built.km).toBeGreaterThan(0.3);
    });

    it('starts and ends near its stops', () => {
      // Every stop is on, or close to, the path network.
      expect(built.maxSnapMetres).toBeLessThan(300);
    });

    it('is mostly on mapped paths', () => {
      // Straight links over holes in the data stay a small share of the walk.
      expect(built.bridgedMetres / (built.km * 1000)).toBeLessThan(0.15);
    });

    it.runIf(route.reference)('is close to its published length', () => {
      const ratio = built.km / route.reference!.km;
      expect(ratio).toBeGreaterThan(0.7);
      expect(ratio).toBeLessThan(1.3);
    });
  });
});
