import { describe, expect, it } from 'vitest';
import { OSM_PARKS, query, toFeatures } from '../scripts/osm/parks.mjs';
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

  it('asks for a park by name, or by box where no name fits', () => {
    expect(query({ area: 'Kranji Marshes' })).toContain('area["name"="Kranji Marshes"]');
    expect(query({ bbox: [1, 2, 3, 4] })).toContain('way(1,2,3,4)');
  });
});
