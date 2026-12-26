import { describe, expect, it } from 'vitest';
import type { Position } from '@/lib/geo';
import { facilitiesFrom, nearLines, placesAlong, treesFrom, TREE_LIMIT } from '@/lib/placesAlong';

const M = 1 / 111_320; // one metre of latitude in degrees
const BASE: Position = [103.85, 1.35];
const at = (east: number, north: number): Position => [BASE[0] + (east * M) / Math.cos((BASE[1] * Math.PI) / 180), BASE[1] + north * M];
const ll = (east: number, north: number) => { const [lng, lat] = at(east, north); return { lng, lat }; };

// A trail running 1 km east along BASE.
const lines = [[at(0, 0), at(1000, 0)]];

describe('nearLines', () => {
  it('keeps points within the distance, measured to the line not its ends, nearest first', () => {
    const near = nearLines([{ id: 'b', ...ll(500, 40) }, { id: 'a', ...ll(200, -10) }, { id: 'far', ...ll(500, 80) }], lines, 50);
    expect(near.map(p => [p.id, p.metres])).toEqual([['a', 10], ['b', 40]]);
  });

  it('measures past the end of a line', () => {
    expect(nearLines([ll(1030, 0)], lines, 50)[0].metres).toBe(30);
  });
});

describe('placesAlong', () => {
  const facilities = [
    { kind: 'toilet' as const, ...ll(100, 20) },
    { kind: 'toilet' as const, ...ll(900, -30) },
    { kind: 'water' as const, ...ll(500, 10) },
    { kind: 'playground' as const, ...ll(500, 400) }, // too far
  ];
  const tree = (ht: string, north: number) => ({ name: `Tree ${ht}`, species: '', where: '', ht, url: null, ...ll(300, north) });

  it('counts each kind near the paths', () => {
    expect(placesAlong(facilities, [], lines)!.counts).toEqual({ toilet: 2, water: 1, shelter: 0, playground: 0 });
  });

  it('lists nearby heritage trees nearest first, up to the limit', () => {
    const trees = Array.from({ length: TREE_LIMIT + 2 }, (_, i) => tree(`HT ${i}`, 90 - i * 10));
    const shown = placesAlong([], [...trees, tree('far', 200)], lines)!.trees;
    expect(shown).toHaveLength(TREE_LIMIT);
    expect(shown[0].ht).toBe(`HT ${TREE_LIMIT + 1}`);
    expect(shown.map(t => t.ht)).not.toContain('far');
  });

  it('gives nothing for a trail with no NParks lines', () => {
    expect(placesAlong(facilities, [], [])).toBeNull();
  });
});

describe('reading the built files', () => {
  it('skips unknown kinds and rows without a point', () => {
    const got = facilitiesFrom({
      type: 'FeatureCollection',
      features: [
        { properties: { kind: 'toilet' }, geometry: { type: 'Point', coordinates: [103.8, 1.3] } },
        { properties: { kind: 'carpark' }, geometry: { type: 'Point', coordinates: [103.8, 1.3] } },
        { properties: { kind: 'water' }, geometry: null },
      ],
    });
    expect(got).toEqual([{ kind: 'toilet', lng: 103.8, lat: 1.3 }]);
  });

  it('keeps only NParks heritage tree links', () => {
    const [ok, odd] = treesFrom({
      type: 'FeatureCollection',
      features: [
        { properties: { name: 'Tembusu', url: 'https://heritagetrees.nparks.gov.sg/ht-2001-01/' }, geometry: { type: 'Point', coordinates: [103.8, 1.3] } },
        { properties: { name: 'Rain Tree', url: 'https://example.com/' }, geometry: { type: 'Point', coordinates: [103.8, 1.3] } },
      ],
    });
    expect(ok.url).toBe('https://heritagetrees.nparks.gov.sg/ht-2001-01/');
    expect(odd.url).toBeNull();
  });
});
