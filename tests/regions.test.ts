import { describe, expect, it } from 'vitest';
import { primaryRegion, regionLabel, trailRegions } from '@/lib/regions';
import { makeTrail } from './fixtures';

describe('trailRegions', () => {
  it('lists the regions a trail is in, in a fixed order', () => {
    expect(trailRegions(makeTrail({ west: true, north: true }))).toEqual(['north', 'west']);
  });

  it('returns an empty list when no region is set', () => {
    expect(trailRegions(makeTrail())).toEqual([]);
  });
});

describe('primaryRegion', () => {
  it('uses the first region the trail is in', () => {
    expect(primaryRegion(makeTrail({ east: true, central: true }))).toBe('east');
  });

  it('falls back to central when no region is set', () => {
    expect(primaryRegion(makeTrail())).toBe('central');
  });
});

describe('regionLabel', () => {
  it('capitalises the region name', () => {
    expect(regionLabel('north')).toBe('North');
  });
});
