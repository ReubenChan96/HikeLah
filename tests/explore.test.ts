import { describe, expect, it } from 'vitest';
import { buildExploreTrail, formatDistanceAway, sortByDistance, splitDistanceText, trailFacilities } from '@/lib/explore';
import type { TrailMeta } from '@/types/trail';
import { makeTrail } from './fixtures';

const meta: TrailMeta = {
  imageUrl: '',
  trailGuideUrl: '',
  headerSubtext: 'Recommended by Hikelah',
  distanceText: '2.5km | Est. 1h 00min',
  extraPills: [],
};

describe('splitDistanceText', () => {
  it('splits the distance and the estimate', () => {
    expect(splitDistanceText('2.5km | Est. 1h 00min')).toEqual(['2.5km', '1h 00min']);
    expect(splitDistanceText('3km')).toEqual(['3km', null]);
    expect(splitDistanceText(undefined)).toEqual([null, null]);
  });
});

describe('trailFacilities', () => {
  it('lists what the trail has', () => {
    expect(trailFacilities(makeTrail({ toilets: true, wildlifeSpotting: true }))).toEqual(['Toilets', 'Wildlife']);
  });
});

describe('buildExploreTrail', () => {
  it('prefers database figures and falls back to metadata', () => {
    const trail = buildExploreTrail(
      makeTrail({ id: 4, name: 'Kent Ridge Park', lengthKm: 3, estimatedHours: 1.5, lat: 1.28, lng: 103.79 }),
      meta,
      new Date('2026-12-26T04:00:00Z'),
    );
    expect(trail.href).toBe('/trails/4');
    expect(trail.distance).toBe('3 km');
    expect(trail.duration).toBe('1h 30min');
    expect(trail.image).toBeNull();
    expect(trail.note).toBe('Recommended by Hikelah');
    expect(trail.hasTracks).toBe(true);
    expect(trail.storedPoint).toEqual({ lat: 1.28, lng: 103.79 });
    expect(trail.navigation?.directionsUrl).toContain('Kent+Ridge+Park');
  });

  it('uses the metadata text when the database has no figures', () => {
    const trail = buildExploreTrail(makeTrail({ name: 'Unknown trail' }), meta);
    expect(trail.distance).toBe('2.5km');
    expect(trail.duration).toBe('1h 00min');
    expect(trail.hasTracks).toBe(false);
    expect(trail.navigation).toBeNull();
  });

  it('labels a trail with a section closed today, and drops the label when it ends', () => {
    const coney = makeTrail({ name: 'Coney Island Park' });
    const during = buildExploreTrail(coney, meta, new Date('2027-01-10T04:00:00Z'));
    expect(during.note).toBe('Section closed');
    expect(during.closed).toBe(false);
    expect(during.closures.length).toBeGreaterThan(0);
    expect(during.closures[0].sourceUrl).toContain('https://');
    expect(buildExploreTrail(coney, meta, new Date('2027-04-01T04:00:00Z')).note).toBe('Recommended by Hikelah');
  });

  it("shows the database's own closure note when no notice is listed", () => {
    const trail = buildExploreTrail(makeTrail({ closureReason: 'The bridge is out' }), meta);
    expect(trail.closures).toEqual([{ what: 'The bridge is out.', detour: null, sourceUrl: null }]);
  });

  it('marks closed trails', () => {
    const trail = buildExploreTrail(makeTrail({ isActive: false }), meta);
    expect(trail.closed).toBe(true);
    expect(trail.note).toBe('Closed');
  });
});

describe('sortByDistance', () => {
  it('puts the nearest trail first and trails with no pin last', () => {
    const trails = [{ id: 1 }, { id: 2 }, { id: 3 }];
    const pins = { 1: { lat: 1.4, lng: 103.9 }, 2: { lat: 1.3, lng: 103.8 }, 3: null };
    expect(sortByDistance(trails, pins, { lat: 1.29, lng: 103.8 }).map(t => t.id)).toEqual([2, 1, 3]);
  });
});

describe('formatDistanceAway', () => {
  it('reads naturally at each scale', () => {
    expect(formatDistanceAway(0.04)).toBe('100 m');
    expect(formatDistanceAway(0.84)).toBe('800 m');
    expect(formatDistanceAway(2.44)).toBe('2.4 km');
    expect(formatDistanceAway(12.6)).toBe('13 km');
  });
});
