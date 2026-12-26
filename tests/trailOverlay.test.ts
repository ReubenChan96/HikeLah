import { describe, expect, it } from 'vitest';
import { outwardSide, shortStation } from '@/lib/trailOverlay';

describe('name tags on the map', () => {
  it('sit on the side facing away from the trail', () => {
    const trail = { south: 1.3, west: 103.8, north: 1.4, east: 103.9 };
    expect(outwardSide(1.39, trail)).toBe('above');
    expect(outwardSide(1.31, trail)).toBe('below');
    expect(outwardSide(1.31, null)).toBe('above');
  });

  it('call a station by its short name', () => {
    expect(shortStation('Bedok Reservoir MRT Station, Exit B')).toBe('Bedok Reservoir');
    expect(shortStation('Bangkit LRT Station')).toBe('Bangkit');
  });
});
