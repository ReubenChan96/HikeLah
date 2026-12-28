import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildGraph, routeNetwork } from '@/lib/routeGraph';
import { buildRoute, networkFor } from '@/lib/buildRoutes';
import { ROUTES, crossingHeading, mapRoutes } from '@/lib/routes';
import { routeLengths } from '@/lib/trailLength';
import { TRAIL_STARTS } from '@/lib/trailNavigation';
import type { TrackCollection } from '@/lib/trailTracks';

// Traces every route on the real NParks Tracks file, so a data refresh that
// breaks a route (a path removed, a park redrawn) fails here, not on the site.
const tracks = JSON.parse(
  readFileSync(path.join(process.cwd(), 'public', 'data', 'merged-NParks-tracks.geojson'), 'utf8'),
) as TrackCollection;
const graph = buildGraph(tracks);
const readData = (file: string) => JSON.parse(readFileSync(path.join(process.cwd(), 'public', 'data', file), 'utf8'));
const loops = readData('park-connector-loops.geojson');
const cycling = readData('cycling-paths.geojson');
const connectorGraph = buildGraph(routeNetwork(tracks, loops, cycling));
const osmGraph = buildGraph(routeNetwork(tracks, loops, cycling, readData('osm-park-paths.geojson')));

describe('routes', () => {
  it('starts every crossing heading with a capital letter', () => {
    for (const route of ROUTES) for (const c of route.crossings ?? []) expect(crossingHeading(c)).toMatch(/^[A-Z]/);
  });

  it("names only ways the map data has, where a route says how to cross between pathways", () => {
    const names = new Set(readData('osm-park-paths.geojson').features.map((f: { properties: { name: string | null } }) => f.properties.name));
    for (const route of ROUTES) for (const c of route.crossings ?? []) for (const name of c.via) expect(names).toContain(name);
  });

  it('have unique ids and belong to a trail we know', () => {
    expect(new Set(ROUTES.map(r => r.id)).size).toBe(ROUTES.length);
    for (const route of ROUTES) expect(Object.keys(TRAIL_STARTS)).toContain(route.trail);
  });

  describe.each(ROUTES.map(r => [r.id, r] as const))('%s', (_, route) => {
    const built = buildRoute(networkFor(route, graph, connectorGraph, osmGraph), route);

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

describe('route lengths', () => {
  // lib/routeLengths.json lets pages show a trail's traced length without
  // tracing it on every request. Run UPDATE_ROUTE_LENGTHS=1 npx vitest run
  // tests/routes.test.ts after changing a route or refreshing the data.
  const built = Object.fromEntries(
    mapRoutes().map(r => [r.trail, buildRoute(networkFor(r, graph, connectorGraph, osmGraph), r).km]),
  );

  it('match the routes as traced now', () => {
    if (process.env.UPDATE_ROUTE_LENGTHS) {
      writeFileSync(path.join(process.cwd(), 'lib', 'routeLengths.json'), `${JSON.stringify(built, null, 2)}\n`);
      return;
    }
    expect(routeLengths).toEqual(built);
  });
});
