import { describe, expect, it } from 'vitest';
import type { Position } from '@/lib/geo';
import {
  attractionsFrom, distanceToLineKm, distanceToTrailKm, formatAttractionDistance, isSamePlace, nearbyAttractions, placeSearchUrl,
  type Attraction,
} from '@/lib/nearbyAttractions';

// 0.009 degrees of latitude is about 1 km.
const KM = 0.009;

const place = (name: string, lat: number, lng = 103.8): Attraction => ({
  name, summary: '', address: '', hours: '', url: null, lat, lng,
});

// A trail running 2 km east-west along latitude 1.3.
const trailLine: Position[] = [[103.8, 1.3], [103.8 + 2 * KM, 1.3]];

describe('distanceToLineKm', () => {
  it('measures to the nearest point of a segment, not its ends', () => {
    const d = distanceToLineKm({ lat: 1.3 + 0.5 * KM, lng: 103.8 + KM }, trailLine);
    expect(d).toBeCloseTo(0.5, 1);
  });

  it('measures to the end when the point is past it', () => {
    const d = distanceToLineKm({ lat: 1.3, lng: 103.8 - KM }, trailLine);
    expect(d).toBeCloseTo(1, 1);
  });

  it('handles a single point and an empty line', () => {
    expect(distanceToLineKm({ lat: 1.3 + KM, lng: 103.8 }, [[103.8, 1.3]])).toBeCloseTo(1, 1);
    expect(distanceToLineKm({ lat: 1.3, lng: 103.8 }, [])).toBe(Infinity);
  });
});

describe('distanceToTrailKm', () => {
  it('uses the lines when there are any, otherwise the pin', () => {
    const p = { lat: 1.3 + 0.2 * KM, lng: 103.8 + KM };
    expect(distanceToTrailKm(p, { lines: [trailLine], pin: { lat: 1.3, lng: 103.8 } })).toBeCloseTo(0.2, 1);
    expect(distanceToTrailKm(p, { lines: [], pin: { lat: 1.3, lng: 103.8 } })).toBeGreaterThan(1);
    expect(distanceToTrailKm(p, { lines: [], pin: null })).toBe(Infinity);
  });
});

describe('nearbyAttractions', () => {
  const trail = { lines: [trailLine], pin: null };
  const at = (km: number, name = `${km} km`) => place(name, 1.3 + km * KM, 103.8 + KM);

  it('shows everything within an easy walk, nearest first, up to the limit', () => {
    const picked = nearbyAttractions([at(0.9), at(0.1), at(0.5), at(0.3), at(2)], trail);
    expect(picked.map(a => a.name)).toEqual(['0.1 km', '0.3 km', '0.5 km', '0.9 km']);
    const many = nearbyAttractions(Array.from({ length: 10 }, (_, i) => at(i / 20, `p${i}`)), trail);
    expect(many).toHaveLength(6);
  });

  it('tops up from further away when few are walkable', () => {
    const picked = nearbyAttractions([at(0.4), at(2.5), at(1.5), at(4)], trail);
    expect(picked.map(a => a.name)).toEqual(['0.4 km', '1.5 km', '2.5 km']);
  });

  it('shows nothing beyond the furthest distance, or for a trail with no location', () => {
    expect(nearbyAttractions([at(3.5)], trail)).toEqual([]);
    expect(nearbyAttractions([at(0.1)], { lines: [], pin: null })).toEqual([]);
  });

  it("leaves out the trail's own park", () => {
    const own = nearbyAttractions([at(0, 'East Coast Park'), at(0.5, 'Katong')], { ...trail, name: 'East Coast Park' });
    expect(own.map(a => a.name)).toEqual(['Katong']);
  });

  it('adds the distance to each one', () => {
    expect(nearbyAttractions([at(0.5)], trail)[0].km).toBeCloseTo(0.5, 1);
  });
});

describe('formatAttractionDistance', () => {
  it('rounds to 50 m under a kilometre and to 0.1 km above', () => {
    expect(formatAttractionDistance(0.04)).toBe('On the trail');
    expect(formatAttractionDistance(0.337)).toBe('350 m away');
    expect(formatAttractionDistance(1.26)).toBe('1.3 km away');
  });
});

describe('attractionsFrom', () => {
  it('reads the built GeoJSON and skips features without a name or point', () => {
    const list = attractionsFrom({
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', properties: { name: 'HortPark', summary: 's', address: 'a', hours: '', url: null }, geometry: { type: 'Point', coordinates: [103.8, 1.28] } },
        { type: 'Feature', properties: { name: '', summary: '', address: '', hours: '', url: null }, geometry: { type: 'Point', coordinates: [103.8, 1.28] } },
        { type: 'Feature', properties: { name: 'No point', summary: '', address: '', hours: '', url: null }, geometry: null },
      ],
    });
    expect(list).toEqual([{ name: 'HortPark', summary: 's', address: 'a', hours: '', url: null, lng: 103.8, lat: 1.28 }]);
    expect(attractionsFrom(null)).toEqual([]);
  });
});

describe('placeSearchUrl', () => {
  it('searches Google Maps for the place in Singapore', () => {
    expect(placeSearchUrl('Raffles\' Landing Site')).toBe(
      'https://www.google.com/maps/search/?api=1&query=Raffles\'%20Landing%20Site%2C%20Singapore',
    );
  });
});

describe('isSamePlace', () => {
  it('matches a trail to its own park by the first two words', () => {
    expect(isSamePlace('Labrador Nature Park', 'Labrador Nature Reserve')).toBe(true);
    expect(isSamePlace('Southern Ridges', 'The Southern Ridges')).toBe(true);
    expect(isSamePlace('MacRitchie Reservoir Trail', 'MacRitchie Reservoir Park')).toBe(true);
  });

  it('keeps different places that share a word', () => {
    expect(isSamePlace('Southern Ridges', 'HortPark')).toBe(false);
    expect(isSamePlace('Kent Ridge Park', 'Kent Vale')).toBe(false);
    expect(isSamePlace('Rail Corridor', 'Rail')).toBe(false);
  });
});
