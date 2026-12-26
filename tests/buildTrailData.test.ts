import { describe, expect, it } from 'vitest';
import { buildCardClasses, buildPills, trailImage } from '@/lib/buildTrailData';
import type { TrailMeta } from '@/types/trail';
import { makeTrail } from './fixtures';

const meta: TrailMeta = {
  imageUrl: '/assets/img/test.jpeg',
  trailGuideUrl: 'https://example.com',
  headerSubtext: 'Recommended by Hikelah',
  distanceText: '2.5km | Est. 1h 00min',
  extraPills: ['Family-friendly'],
};

describe('buildCardClasses', () => {
  it('adds region, type, terrain and sighting classes', () => {
    const trail = makeTrail({
      north: true,
      central: true,
      trailType: 'Challenge Trails',
      forestedTrail: true,
      wildlifeSpotting: true,
    });
    expect(buildCardClasses(trail).split(' ')).toEqual([
      'region-north',
      'region-central',
      'type-challenge',
      'trail-forest',
      'sight-animal',
    ]);
  });

  it('adds a difficulty class', () => {
    expect(buildCardClasses(makeTrail({ trailType: 'x', difficulty: ' Easy ' }))).toBe('difficulty-easy');
  });

  it('skips unknown trail types', () => {
    expect(buildCardClasses(makeTrail({ trailType: 'Something else' }))).toBe('');
  });
});

describe('buildPills', () => {
  it('joins regions, labels the type and adds extra pills from metadata', () => {
    const trail = makeTrail({ north: true, west: true, trailType: 'Park Connector', casualWalk: true });
    expect(buildPills(trail, meta)).toEqual([
      'North-West',
      'Park Connector',
      'Paved Trails',
      'Casual Walk',
      'Family-friendly',
    ]);
  });

  it('calls a trail with both surfaces a mixed trail', () => {
    const trail = makeTrail({ forestedTrail: true, casualWalk: true });
    expect(buildPills(trail, undefined)).toContain('Mixed Trail');
  });

  it('works without metadata', () => {
    expect(buildPills(makeTrail({ forestedTrail: true }), undefined)).toEqual(['Nature Park', 'Offroad Trails']);
  });
});

describe('trailImage', () => {
  it('returns the photo path', () => {
    expect(trailImage(meta)).toBe('/assets/img/test.jpeg');
  });

  it('returns null for an empty path, a placeholder or no metadata', () => {
    expect(trailImage({ ...meta, imageUrl: '' })).toBeNull();
    expect(trailImage({ ...meta, imageUrl: '/assets/img/placeholder.jpeg' })).toBeNull();
    expect(trailImage(undefined)).toBeNull();
  });
});
