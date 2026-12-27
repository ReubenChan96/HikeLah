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
  TRAIL_PINS,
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
    expect(nav!.startName).toBe('Mount Faber Park');
    expect(nav!.route?.label).toBe('Walk the route');
    expect(nav!.route?.fromStart).toBe(true);
  });

  it('knows when a route begins somewhere other than the start', () => {
    // Directions go to the station in Bukit Timah, the route starts in Tanjong Pagar.
    expect(trailNavigation('Rail Corridor', null)!.route?.fromStart).toBe(false);
  });

  it('falls back to coordinates for a trail with no named start', () => {
    const nav = trailNavigation('A new trail', { lat: 1.3, lng: 103.9 });
    expect(query(nav!.directionsUrl).get('destination')).toBe('1.3,103.9');
    expect(nav!.startName).toBeNull();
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
  it('keeps a stored point when the trail has no fixed pin', () => {
    expect(trailPin('Labrador Nature Park', { lat: 1.266, lng: 103.8025 })).toEqual({ lat: 1.266, lng: 103.8025 });
  });

  it('uses the fixed pin when the stored point is known to be wrong', () => {
    expect(trailPin('Rail Corridor', { lat: 1.3318, lng: 103.8239 })).toEqual(TRAIL_PINS['Rail Corridor']);
    expect(trailPin('Bukit Gombak Park', null)).toEqual(TRAIL_PINS['Bukit Gombak Park']);
  });

  it('gives no pin for the island-centre placeholder or a missing point', () => {
    expect(trailPin('Round Island Park Connector', { lat: 1.3521, lng: 103.8198 })).toBeNull();
    expect(trailPin('Labrador Nature Park', null)).toBeNull();
  });
});
