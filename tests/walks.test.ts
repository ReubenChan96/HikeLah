import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildCardClasses } from '@/lib/buildTrailData';
import { buildRoute, networkFor } from '@/lib/buildRoutes';
import { FAMILY_MAX_KM } from '@/lib/familyTrails';
import { buildGraph, routeNetwork } from '@/lib/routeGraph';
import { mapRoutes, ROUTES } from '@/lib/routes';
import { TRAIL_STARTS } from '@/lib/trailNavigation';
import type { TrackCollection } from '@/lib/trailTracks';
import { WALKS, walksOf, walksSummary, walkStops } from '@/lib/walks';
import { makeTrail } from './fixtures';

const readData = (file: string) => JSON.parse(readFileSync(path.join(process.cwd(), 'public', 'data', file), 'utf8'));
const tracks = readData('merged-NParks-tracks.geojson') as TrackCollection;
const graph = buildGraph(tracks);
const loops = readData('park-connector-loops.geojson');
const cycling = readData('cycling-paths.geojson');
const connectorGraph = buildGraph(routeNetwork(tracks, loops, cycling));
const osmGraph = buildGraph(routeNetwork(tracks, loops, cycling, readData('osm-park-paths.geojson')));

describe('walks', () => {
  it.each(WALKS.map(w => [w.name, w] as const))('%s fits its level, trail and route', (_, walk) => {
    expect(Object.keys(TRAIL_STARTS)).toContain(walk.trail);
    expect(walkStops(walk).length).toBeGreaterThan(1);
    // docs/levels.md
    if (walk.level === 'basic') {
      expect(walk.km).toBeLessThanOrEqual(FAMILY_MAX_KM);
      expect(walk.hours).toBeLessThanOrEqual(2);
    }
    if (walk.level === 'intermediate') expect(walk.hours).toBeLessThanOrEqual(5);
    if (walk.level === 'advanced') expect(walk.hours).toBeGreaterThan(4);

    if ('via' in walk.way) return;
    const id = walk.way.route;
    const route = ROUTES.find(r => r.id === id);
    expect(route?.trail).toBe(walk.trail);
    expect(route?.shape).toBe(walk.shape);
    const ratio = buildRoute(networkFor(route!, graph, connectorGraph, osmGraph), route!).km / walk.km;
    expect(ratio).toBeGreaterThan(0.7);
    expect(ratio).toBeLessThan(1.3);
  });

  it('lists a trail’s walks gentlest level first, then shortest', () => {
    expect(walksOf('MacRitchie Reservoir Trail').map(w => [w.level, w.km])).toEqual([
      ['basic', 5.3],
      ['basic', 5.8],
      ['intermediate', 10.3],
      ['intermediate', 11],
      ['advanced', 9.5],
    ]);
    expect(walksOf('Kranji Marshes')).toEqual([]);
  });

  it('sums them up for the trail list', () => {
    expect(walksSummary('MacRitchie Reservoir Trail')).toBe('5 walks, Basic to Advanced');
    expect(walksSummary('Bukit Timah Nature Reserve')).toBe('3 walks, all Intermediate');
    expect(walksSummary('Kranji Marshes')).toBeNull();
  });

  it('shows a trail under the level of each of its walks', () => {
    const classes = buildCardClasses(makeTrail({ name: 'MacRitchie Reservoir Trail', difficulty: 'Intermediate' })).split(' ');
    expect(classes).toEqual(expect.arrayContaining(['level-basic', 'level-intermediate', 'level-advanced']));
  });
});

describe('mapRoutes', () => {
  it('keeps the first route of each trail', () => {
    const drawn = mapRoutes();
    expect(new Set(drawn.map(r => r.trail)).size).toBe(drawn.length);
    expect(drawn.find(r => r.trail === 'MacRitchie Reservoir Trail')?.id).toBe('macritchie-treetop');
  });
});
