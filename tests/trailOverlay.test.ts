import { describe, expect, it } from 'vitest';
import { outwardSide, sideAwayFrom } from '@/lib/trailOverlay';

describe('name tags on the map', () => {
  it('sit on the side facing away from the trail', () => {
    const trail = { south: 1.3, west: 103.8, north: 1.4, east: 103.9 };
    expect(outwardSide(1.39, trail)).toBe('above');
    expect(outwardSide(1.31, trail)).toBe('below');
    expect(outwardSide(1.31, null)).toBe('above');
  });
});

describe('sideAwayFrom', () => {
  it('puts the start and its station on opposite sides', () => {
    const start = { lat: 1.4161, lng: 103.914 };
    const exit = { lat: 1.4151, lng: 103.911 };
    expect(sideAwayFrom(start, exit)).toBe('above');
    expect(sideAwayFrom(exit, start)).toBe('below');
    expect(sideAwayFrom(exit, exit)).toBe('above');
  });
});
