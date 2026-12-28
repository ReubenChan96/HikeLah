import { describe, expect, it } from 'vitest';
import { buildExploreTrail, formatDistanceAway, NEAREST_COUNT, nearestTrails, panelLengths, sortByDistance, trailFacilities } from '@/lib/explore';
import type { TrailMeta } from '@/types/trail';
import { makeTrail } from './fixtures';

const meta: TrailMeta = {
  imageUrl: '',
  trailGuideUrl: '',
  headerSubtext: 'Recommended by Hikelah',
  extraPills: [],
};

describe('trailFacilities', () => {
  it('lists what the trail has', () => {
    expect(trailFacilities(makeTrail({ toilets: true, wildlifeSpotting: true }))).toEqual(['Toilets', 'Wildlife']);
  });
});

describe('buildExploreTrail', () => {
  it('shows the database figures', () => {
    const trail = buildExploreTrail(
      makeTrail({ id: 4, name: 'Kent Ridge Park', difficulty: 'Moderate', lengthKm: 3, estimatedHours: 1.5, lat: 1.28, lng: 103.79 }),
      meta,
      new Date('2026-12-26T04:00:00Z'),
    );
    expect(trail.href).toBe('/trails/4');
    expect(trail.level).toBe('intermediate');
    expect(trail.distance).toBe('3 km');
    expect(trail.duration).toBe('1h 30min');
    expect(trail.image).toBeNull();
    expect(trail.note).toBe('Recommended by Hikelah');
    expect(trail.hasTracks).toBe(true);
    expect(trail.storedPoint).toEqual({ lat: 1.28, lng: 103.79 });
    expect(trail.navigation?.directionsUrl).toContain('Kent+Ridge+Park');
  });

  it('leaves out figures the database lacks', () => {
    const trail = buildExploreTrail(makeTrail({ name: 'Unknown trail' }), meta);
    expect(trail.level).toBeNull();
    expect(trail.distance).toBeNull();
    expect(trail.duration).toBeNull();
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

describe('nearestTrails', () => {
  const trails = Array.from({ length: 9 }, (_, i) => ({ id: i }));
  // Each a bit further north, and one with no pin.
  const pins = Object.fromEntries(trails.map(({ id }) => [id, id === 1 ? null : { lat: 1.3 + id / 100, lng: 103.8 }]));

  it('keeps only the few nearest, nearest first', () => {
    const ids = nearestTrails(trails, pins, { lat: 1.39, lng: 103.8 }).map(t => t.id);
    expect(ids).toEqual([8, 7, 6, 5, 4]);
    expect(ids).toHaveLength(NEAREST_COUNT);
  });

  it('leaves out a trail with no pin, even when there are few', () => {
    expect(nearestTrails(trails.slice(0, 3), pins, { lat: 1.3, lng: 103.8 }).map(t => t.id)).toEqual([0, 2]);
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

describe('panelLengths', () => {
  const trail = { distance: '4.3 km', lengthKm: 4.3 };

  it('shows the full trail when there is no route', () => {
    expect(panelLengths(trail, null)).toEqual({ fullTrail: '4.3 km', walkKm: false });
  });

  it('shows only the walk distances when the trace is within 10%', () => {
    expect(panelLengths(trail, { km: 4.6 })).toEqual({ fullTrail: null, walkKm: true });
  });

  it('keeps the published length when the trace is far off, like Bedok Reservoir', () => {
    expect(panelLengths(trail, { km: 5.5 })).toEqual({ fullTrail: '4.3 km', walkKm: false });
  });

  it('shows the walk distances when there is no published length', () => {
    expect(panelLengths({ distance: null, lengthKm: null }, { km: 2 })).toEqual({ fullTrail: null, walkKm: true });
  });
});
