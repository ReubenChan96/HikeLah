import { describe, expect, it } from 'vitest';
import { buildCardClasses, buildCardData, buildPills, buildSightings } from '@/lib/buildTrailData';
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

describe('buildSightings', () => {
  it('lists flora and wildlife sightings', () => {
    const trail = makeTrail({ floraFaunaSpotting: true, wildlifeSpotting: true });
    expect(buildSightings(trail).map(s => s.tooltiptext)).toEqual(['Flora & Fauna', 'Wildlife']);
  });
});

describe('buildCardData', () => {
  it('prefers metadata for image and distance', () => {
    const card = buildCardData(makeTrail({ id: 7, lengthKm: 3 }), meta);
    expect(card.cardLink).toBe('/trails/7');
    expect(card.cardImage).toBe(meta.imageUrl);
    expect(card.cardDistance).toBe(meta.distanceText);
  });

  it('falls back to the banner image and the length in km', () => {
    const card = buildCardData(makeTrail({ lengthKm: 3 }), undefined);
    expect(card.cardImage).toBe('/assets/img/explore-banner.png');
    expect(card.cardDistance).toBe('3km');
  });
});
