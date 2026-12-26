import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { LatLng } from '@/lib/geo';
import { TRAIL_TRACK_PARKS } from '@/lib/trailTracks';
import { TRAIL_PINS, trailPin } from '@/lib/trailNavigation';

// The trails table's lat and lng, read from the live database on 26 Dec 2026.
// Update this when a trail's stored point changes.
const STORED: Record<string, LatLng> = {
  'Punggol Promenade Nature Walk': { lat: 1.4126, lng: 103.9094 },
  'Round Island Park Connector': { lat: 1.3521, lng: 103.8198 },
  'Rail Corridor': { lat: 1.3318, lng: 103.8239 },
  'Eastern Corridor': { lat: 1.3236, lng: 103.9273 },
  'Bidadari Park Connector': { lat: 1.3329, lng: 103.8726 },
  'Bukit Batok Nature Park Walking Trail': { lat: 1.349, lng: 103.7596 },
  'TreeTop Walk (From Windsor Nature Park)': { lat: 1.352, lng: 103.8198 },
  'Coney Island Park': { lat: 1.3991, lng: 103.9305 },
  'Marang Trail and Faber Walk, Mt Faber Park': { lat: 1.2768, lng: 103.8218 },
  'Western Adventure Loop': { lat: 1.349, lng: 103.7468 },
  'Southern Ridges': { lat: 1.2718, lng: 103.8072 },
  'Bukit Timah Nature Reserve': { lat: 1.352, lng: 103.7767 },
  'MacRitchie Reservoir Trail': { lat: 1.3436, lng: 103.8198 },
  'Labrador Nature Park': { lat: 1.266, lng: 103.8025 },
  'Sungei Buloh Wetland Reserve': { lat: 1.4454, lng: 103.7233 },
  'Chestnut Nature Park': { lat: 1.3787, lng: 103.7751 },
  'East Coast Park': { lat: 1.3007, lng: 103.9127 },
  'Bedok Reservoir Park': { lat: 1.3382, lng: 103.9303 },
  'Kent Ridge Park': { lat: 1.2895, lng: 103.7827 },
  'Coast to Coast Trail': { lat: 1.3521, lng: 103.8198 },
  'Sentosa Nature Trails': { lat: 1.2481, lng: 103.8286 },
  'Changi Beach Park': { lat: 1.3907, lng: 103.9863 },
  'Bukit Gombak Park': { lat: 1.3583, lng: 103.7521 },
  'Bishan-Ang Mo Kio Park': { lat: 1.3616, lng: 103.8485 },
  'Kranji Marshes': { lat: 1.4339, lng: 103.7368 },
  // Added by prisma/migrations/20261227020000_ridge_and_mandai_trails
  'Mount Faber to Labrador': { lat: 1.266, lng: 103.8213 },
  'Henderson Waves and Telok Blangah Hill': { lat: 1.2719, lng: 103.8193 },
  'Bukit Timah to Mandai': { lat: 1.34067, lng: 103.77905 },
  'Mandai Track 15': { lat: 1.377, lng: 103.7767 },
};

interface Feature {
  properties: { park?: string };
  geometry: { type: string; coordinates: number[][] | number[][][] };
}

const collection = JSON.parse(
  readFileSync(path.join(process.cwd(), 'public/data/merged-NParks-tracks.geojson'), 'utf8'),
) as { features: Feature[] };

function pointsOf(parks: string[]): number[][] {
  const wanted = new Set(parks);
  const points: number[][] = [];
  for (const f of collection.features) {
    if (!wanted.has(f.properties.park ?? '')) continue;
    const lines = f.geometry.type === 'MultiLineString'
      ? (f.geometry.coordinates as number[][][])
      : [f.geometry.coordinates as number[][]];
    for (const line of lines) points.push(...line);
  }
  return points;
}

// Metres from a point to the nearest vertex of a set of lines.
function metresToLines(point: LatLng, points: number[][]): number {
  const kmPerDegree = 111.32;
  const cosLat = Math.cos((point.lat * Math.PI) / 180);
  let best = Infinity;
  for (const [lng, lat] of points) {
    const d = Math.hypot((lng - point.lng) * cosLat, lat - point.lat) * kmPerDegree * 1000;
    if (d < best) best = d;
  }
  return best;
}

describe('trail pins', () => {
  it('puts every trail with NParks lines within 500 m of them', () => {
    const far: string[] = [];
    for (const [name, parks] of Object.entries(TRAIL_TRACK_PARKS)) {
      const pin = trailPin(name, STORED[name] ?? null);
      if (!pin) continue;
      const metres = metresToLines(pin, pointsOf(parks));
      if (metres > 500) far.push(`${name}: ${Math.round(metres)} m`);
    }
    expect(far).toEqual([]);
  });

  it('puts every fixed pin on NParks lines', () => {
    const lines: Record<string, string[]> = {
      ...TRAIL_TRACK_PARKS,
      'Coast to Coast Trail': ['Jlg: Lakeside Garden'],
    };
    for (const [name, pin] of Object.entries(TRAIL_PINS)) {
      expect(lines[name], name).toBeDefined();
      expect(metresToLines(pin, pointsOf(lines[name])), name).toBeLessThan(5);
    }
  });

  it('never pins a trail on the island centre', () => {
    for (const [name, point] of Object.entries(STORED)) {
      const pin = trailPin(name, point);
      if (pin) expect(Math.hypot(pin.lat - 1.352, pin.lng - 103.82), name).toBeGreaterThan(0.0015);
    }
  });
});
