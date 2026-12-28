import { afterEach, describe, expect, it, vi } from 'vitest';
import { OSM_LINKS, OSM_PARKS, buildCollection, fetchPark, query, toFeatures } from '../scripts/osm/parks.mjs';
import { ROUTES } from '@/lib/routes';
import { TRAIL_STARTS } from '@/lib/trailNavigation';

describe('OpenStreetMap park paths', () => {
  it('only covers trails we know', () => {
    for (const park of OSM_PARKS) expect(Object.keys(TRAIL_STARTS)).toContain(park.trail);
  });

  it('turns Overpass ways into lines and skips anything else', () => {
    const features = toFeatures('Kranji Marshes', [
      { type: 'way', id: 1, tags: { highway: 'footway', bridge: 'boardwalk' }, geometry: [{ lat: 1.43, lon: 103.73 }, { lat: 1.431, lon: 103.731 }] },
      { type: 'way', id: 2, tags: { highway: 'path' }, geometry: [{ lat: 1.43, lon: 103.73 }] },
      { type: 'node', id: 3 },
    ]);
    expect(features).toHaveLength(1);
    expect(features[0].properties).toMatchObject({ trail: 'Kranji Marshes', osmId: 1, highway: 'footway', bridge: true });
    expect(features[0].geometry.coordinates[0]).toEqual([103.73, 1.43]);
  });

  it('keeps a roof, an underpass and a road crossing for the gaps', () => {
    const line = [{ lat: 1.41, lon: 103.91 }, { lat: 1.411, lon: 103.911 }];
    const [covered, crossing, open] = toFeatures('Coast to Coast Trail', [
      { type: 'way', id: 1, tags: { highway: 'footway', covered: 'yes' }, geometry: line },
      { type: 'way', id: 2, tags: { highway: 'footway', footway: 'crossing', crossing: 'traffic_signals' }, geometry: line },
      { type: 'way', id: 3, tags: { highway: 'footway', covered: 'partial', tunnel: 'yes' }, geometry: line },
    ], 'coast-to-coast');
    expect(covered.properties).toMatchObject({ covered: true, crossing: null, link: 'coast-to-coast' });
    expect(crossing.properties).toMatchObject({ covered: null, crossing: 'traffic_signals' });
    expect(open.properties).toMatchObject({ covered: null, tunnel: true });
  });

  it('asks for streets as well as paths only across a route gap', () => {
    expect(query({ bbox: [1, 2, 3, 4], link: 'x' })).toContain('residential');
    expect(query({ bbox: [1, 2, 3, 4] })).not.toContain('residential');
    expect(query({ bbox: [1, 2, 3, 4], link: 'x' })).not.toMatch(/trunk|motorway/);
    for (const gap of OSM_LINKS) expect(ROUTES.map(r => r.id)).toContain(gap.link);
  });

  it('asks for a park by name, or by box where no name fits', () => {
    expect(query({ area: 'Kranji Marshes' })).toContain('area["name"="Kranji Marshes"]');
    expect(query({ bbox: [1, 2, 3, 4] })).toContain('way(1,2,3,4)');
  });

  it('keeps Singapore only, whatever the park name matches elsewhere', () => {
    expect(query({ area: 'Coney Island Park' })).toContain('(1.13,103.55,1.48,104.1)');
    const features = toFeatures('Coney Island Park', [
      { type: 'way', id: 1, tags: { highway: 'path' }, geometry: [{ lat: 40.57, lon: -73.98 }, { lat: 40.58, lon: -73.97 }] },
      { type: 'way', id: 2, tags: { highway: 'path' }, geometry: [{ lat: 1.41, lon: 103.92 }, { lat: 1.411, lon: 103.921 }] },
    ]);
    expect(features.map((f: { properties: { osmId: number } }) => f.properties.osmId)).toEqual([2]);
  });

  it('writes the licence, the credit and the download date', () => {
    const file = buildCollection([], new Date('2026-12-27T02:00:00Z'));
    expect(file.licence).toContain('Open Database Licence');
    expect(file.attribution).toContain('© OpenStreetMap contributors');
    expect(file.downloaded).toBe('2026-12-27');
  });

  describe('when Overpass runs out of time', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('stops rather than keep part of a park', async () => {
      vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ remark: 'runtime error: timeout', elements: [] }))));
      await expect(fetchPark({ trail: 'Kranji Marshes', area: 'Kranji Marshes' })).rejects.toThrow('timeout');
    });
  });
});
