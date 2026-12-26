import { describe, expect, it } from 'vitest';
import { trailAmenities } from '@/lib/facilities';
import { makeTrail } from './fixtures';

const labels = (trail: Parameters<typeof trailAmenities>[0], counts: Parameters<typeof trailAmenities>[1]) => {
  const { available, unrecorded } = trailAmenities(trail, counts);
  return [available.map(f => f.label), unrecorded.map(f => f.label)];
};

describe('trailAmenities', () => {
  it('lists a "no" as not recorded, because it can mean nobody has checked', () => {
    expect(labels(makeTrail({ toilets: true }), null)).toEqual([
      ['Toilets'],
      ['Shelters', 'Dogs allowed', 'Wheelchair access'],
    ]);
  });

  it('counts a facility on the map near the path as there', () => {
    const counts = { toilet: 0, water: 2, shelter: 3, playground: 0 };
    expect(labels(makeTrail({}), counts)).toEqual([['Shelters'], ['Toilets', 'Dogs allowed', 'Wheelchair access']]);
  });
});
