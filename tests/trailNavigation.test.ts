import { describe, expect, it } from 'vitest';
import {
  MAX_MOBILE_WAYPOINTS,
  TRAIL_ROUTES,
  TRAIL_STARTS,
  directionsUrl,
  isIslandCentre,
  routeUrl,
  trailNavigation,
  trailPin,
} from '@/lib/trailNavigation';

const query = (url: string) => new URL(url).searchParams;

describe('directionsUrl', () => {
  it('builds a Maps URL from the current location to a named place', () => {
    const url = directionsUrl('Kent Ridge Park, Singapore');
    expect(url.startsWith('https://www.google.com/maps/dir/?api=1&')).toBe(true);
    expect(query(url).get('destination')).toBe('Kent Ridge Park, Singapore');
    expect(query(url).has('origin')).toBe(false);
    expect(query(url).has('travelmode')).toBe(false);
  });

  it('takes coordinates and a travel mode', () => {
    const url = directionsUrl({ lat: 1.27, lng: 103.8 }, 'walking');
    expect(query(url).get('destination')).toBe('1.27,103.8');
    expect(query(url).get('travelmode')).toBe('walking');
  });
});

describe('routeUrl', () => {
  it('lists the stops in order, separated by pipes', () => {
    const url = routeUrl({
      origin: 'A',
      waypoints: ['B', { lat: 1.3, lng: 103.8 }],
      destination: 'C',
      mode: 'walking',
      label: 'Walk',
    });
    expect(query(url).get('origin')).toBe('A');
    expect(query(url).get('waypoints')).toBe('B|1.3,103.8');
    expect(query(url).get('destination')).toBe('C');
    expect(query(url).get('travelmode')).toBe('walking');
  });

  it('leaves out waypoints when there are none', () => {
    const url = routeUrl({ origin: 'A', waypoints: [], destination: 'C', mode: 'bicycling', label: 'Ride' });
    expect(query(url).has('waypoints')).toBe(false);
  });

  it('refuses more waypoints than Google Maps follows on a phone', () => {
    const waypoints = Array.from({ length: MAX_MOBILE_WAYPOINTS + 1 }, (_, i) => `Stop ${i}`);
    expect(() => routeUrl({ origin: 'A', waypoints, destination: 'C', mode: 'walking', label: 'Walk' })).toThrow();
  });

  it('builds every curated route within the 2,048 character limit', () => {
    for (const route of Object.values(TRAIL_ROUTES)) {
      expect(routeUrl(route).length).toBeLessThanOrEqual(2048);
    }
  });
});

describe('trailNavigation', () => {
  it('sends people to the named start and adds the route when there is one', () => {
    const nav = trailNavigation('Southern Ridges', null);
    expect(query(nav!.directionsUrl).get('destination')).toBe(TRAIL_STARTS['Southern Ridges']);
    expect(nav!.route?.label).toBe('Walk the route');
  });

  it('falls back to coordinates for a trail with no named start', () => {
    const nav = trailNavigation('A new trail', { lat: 1.3, lng: 103.9 });
    expect(query(nav!.directionsUrl).get('destination')).toBe('1.3,103.9');
    expect(nav!.route).toBeNull();
  });

  it('returns null when there is nowhere to send people', () => {
    expect(trailNavigation('A new trail', null)).toBeNull();
  });
});

describe('isIslandCentre', () => {
  it('spots the island-centre placeholder some rows use', () => {
    expect(isIslandCentre({ lat: 1.3521, lng: 103.8198 })).toBe(true);
    expect(isIslandCentre({ lat: 1.3436, lng: 103.8198 })).toBe(false);
  });
});

describe('trailPin', () => {
  const lines = { south: 1.3668, west: 103.7511, north: 1.3679, east: 103.7535 };

  it('keeps a stored point that sits on the trail', () => {
    expect(trailPin({ lat: 1.367, lng: 103.752 }, lines)).toEqual({ lat: 1.367, lng: 103.752 });
  });

  const expectMiddle = (pin: { lat: number; lng: number } | null) => {
    expect(pin?.lat).toBeCloseTo(1.36735, 6);
    expect(pin?.lng).toBeCloseTo(103.7523, 6);
  };

  it('moves a stored point that is far from the lines to their middle', () => {
    expectMiddle(trailPin({ lat: 1.3583, lng: 103.7521 }, lines));
  });

  it('replaces the island-centre placeholder with the lines', () => {
    expectMiddle(trailPin({ lat: 1.3521, lng: 103.8198 }, lines));
  });

  it('shows no pin for an island-wide trail with no lines', () => {
    expect(trailPin({ lat: 1.3521, lng: 103.8198 }, null)).toBeNull();
    expect(trailPin(null, null)).toBeNull();
  });
});
