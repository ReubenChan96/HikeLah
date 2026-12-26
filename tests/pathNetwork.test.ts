import { describe, expect, it } from 'vitest';
import type { Position } from '@/lib/geo';
import {
  buildOverview,
  buildTiles,
  stitchByType,
  stitchLines,
  tileId,
  tileOf,
  tilesInBounds,
} from '@/lib/pathNetwork';
import type { TrackCollection } from '@/lib/trailTracks';

const a: Position = [103.8, 1.3];
const b: Position = [103.801, 1.3];
const c: Position = [103.802, 1.301];
const d: Position = [103.803, 1.3];

describe('stitchLines', () => {
  it('joins pieces that meet end to end, whichever way they point', () => {
    const joined = stitchLines([
      [b, c],
      [a, b],
      [d, c], // backwards
    ]);
    expect(joined).toEqual([[a, b, c, d]]);
  });

  it('keeps separate lines separate', () => {
    expect(stitchLines([[a, b], [c, d]])).toHaveLength(2);
  });

  it('drops one-point lines', () => {
    expect(stitchLines([[a]])).toEqual([]);
  });
});

const collection: TrackCollection = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', properties: { type: 'Footpath' }, geometry: { type: 'LineString', coordinates: [a, b] } },
    { type: 'Feature', properties: { type: 'Footpath' }, geometry: { type: 'LineString', coordinates: [b, c] } },
    { type: 'Feature', properties: { type: 'Staircase' }, geometry: { type: 'LineString', coordinates: [c, d] } },
    // Far away, in another tile
    {
      type: 'Feature',
      properties: { type: 'Footpath' },
      geometry: { type: 'LineString', coordinates: [[103.95, 1.4], [103.96, 1.41]] },
    },
  ],
};

describe('stitchByType', () => {
  it('only joins lines of the same type', () => {
    const stitched = stitchByType(collection);
    expect(stitched.get('Footpath')).toHaveLength(2);
    expect(stitched.get('Staircase')).toHaveLength(1);
  });
});

describe('buildOverview', () => {
  it('drops scraps shorter than the minimum and rounds coordinates', () => {
    const overview = buildOverview(stitchByType(collection), { tolerance: 0.0002, decimals: 3, minLength: 0.005 });
    const footpath = overview.features.find(f => f.properties.type === 'Footpath');
    // a-b-c is about 0.0024 long, under the minimum; the far line is 0.014
    expect(footpath?.geometry.coordinates).toEqual([[[103.95, 1.4], [103.96, 1.41]]]);
    expect(overview.features.find(f => f.properties.type === 'Staircase')).toBeUndefined();
  });
});

describe('zero-length lines', () => {
  it('drops a line whose points round to the same spot', () => {
    const tiny: TrackCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { type: 'Footpath' },
          geometry: { type: 'LineString', coordinates: [[103.800001, 1.3], [103.800002, 1.3]] },
        },
      ],
    };
    expect(buildTiles(stitchByType(tiny)).size).toBe(0);
  });
});

describe('tiles', () => {
  it('puts a point in the 0.04 degree square it falls in', () => {
    expect(tileOf([103.551, 1.151])).toEqual({ x: 0, y: 0 });
    expect(tileOf([103.8, 1.3])).toEqual({ x: 6, y: 3 });
    expect(tileId({ x: 6, y: 3 })).toBe('6_3');
  });

  it('lists the tiles on screen plus a margin', () => {
    const ids = tilesInBounds({ south: 1.3, west: 103.8, north: 1.305, east: 103.805 });
    expect(ids).toContain('6_3');
    expect(ids).toHaveLength(9); // one tile on screen, one of margin all round
  });

  it('builds one collection per tile that has paths', () => {
    const tiles = buildTiles(stitchByType(collection));
    expect([...tiles.keys()].sort()).toEqual(['10_6', '6_3']);
    expect(tiles.get('6_3')?.features.map(f => f.properties.type).sort()).toEqual(['Footpath', 'Staircase']);
  });
});
