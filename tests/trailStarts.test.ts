import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { directionsUrl } from '@/lib/directions';
import type { LatLng } from '@/lib/geo';
import { mapRoutes } from '@/lib/routes';
import { trailMetadata } from '@/lib/trailMetadata';
import { fromStation, metresApart, startUrl, TRAIL_STARTS, trailStart, walkMinutes } from '@/lib/trailStarts';

type Coords = number[] | Coords[];
interface Collection {
  features: { properties: Record<string, string>; geometry: { coordinates: Coords } }[];
}
const read = (file: string): Collection =>
  JSON.parse(readFileSync(path.join(process.cwd(), 'public', 'data', file), 'utf8'));

const starts = Object.entries(TRAIL_STARTS);
const places = starts.flatMap(([trail, start]) => [start, ...(start.others ?? [])].map(place => ({ trail, place })));

describe('trail starts', () => {
  it('give every trail one start', () => {
    expect(Object.keys(TRAIL_STARTS).sort()).toEqual(Object.keys(trailMetadata).sort());
  });

  it('use exits where the station data has them', () => {
    const exits = new Map(
      read('mrt-exits.geojson').features.map(f => [`${f.properties.station}, ${f.properties.exit}`.toLowerCase(), f.geometry.coordinates as number[]]),
    );
    for (const { trail, place } of places) {
      if (!place.exit) continue;
      const name = place.station.endsWith(' LRT') ? place.station : `${place.station} MRT`;
      const found = exits.get(`${name} Station, ${place.exit.label}`.toLowerCase());
      expect(found, `${trail}: ${place.station} ${place.exit.label}`).toBeDefined();
      expect(metresApart(place.exit, { lng: found![0], lat: found![1] }), `${trail}: ${place.station}`).toBeLessThan(30);
    }
  });

  it('say how to go on from the station: a walk, or the next ride', () => {
    for (const { trail, place } of places) {
      const minutes = walkMinutes(place);
      if (minutes === null) expect('then' in place && place.then, trail).toBeTruthy();
      else expect(minutes, `${trail}: ${place.name}`).toBeLessThanOrEqual(25);
    }
    for (const [trail, start] of starts) expect(Boolean(start.exit) !== Boolean(start.then), trail).toBe(true);
  });

  it('stand on or beside a mapped path', () => {
    const points: LatLng[] = [];
    const collect = (c: Coords) => {
      if (typeof c[0] === 'number') points.push({ lng: c[0], lat: c[1] as number });
      else (c as Coords[]).forEach(collect);
    };
    for (const file of ['merged-NParks-tracks.geojson', 'osm-park-paths.geojson', 'park-connector-loops.geojson']) {
      for (const f of read(file).features) collect(f.geometry.coordinates);
    }
    for (const { trail, place } of places) {
      const metres = Math.min(...points.map(p => metresApart(p, place.at)));
      expect(metres, `${trail}: ${place.name}`).toBeLessThan(150);
    }
  });

  it("are where the map's walk starts", () => {
    for (const route of mapRoutes()) {
      const stop = route.stops.find(s => s.start) ?? route.stops[0];
      const start = trailStart(route.trail)!;
      expect(metresApart({ lng: stop.at[0], lat: stop.at[1] }, start.at), route.trail).toBeLessThan(50);
    }
  });

  // Notices give no coordinates, so these are placed by hand from
  // lib/closures.ts. Add a spot when a notice closes somewhere people start.
  it('stay clear of closed places', () => {
    const closed = [
      { what: 'Punggol Point Park', lng: 103.9117, lat: 1.4212, metres: 250 },
      { what: 'Berlayar Creek boardwalk', lng: 103.803, lat: 1.2705, metres: 170 },
      { what: 'Forest Walk, Telok Blangah Hill', lng: 103.8075, lat: 1.2785, metres: 150 },
    ];
    for (const { trail, place } of places) {
      for (const spot of closed) {
        expect(metresApart(place.at, spot), `${trail}: ${place.name} is at ${spot.what}`).toBeGreaterThan(spot.metres);
      }
    }
  });

  it('offer at most three other places', () => {
    for (const [trail, start] of starts) expect(start.others?.length ?? 1, trail).toBeLessThanOrEqual(3);
  });

  it('are null for a trail we have not picked one for', () => {
    expect(trailStart('Unknown trail')).toBeNull();
    expect(trailStart('constructor')).toBeNull();
  });
});

describe('what the page says', () => {
  it("answers a newcomer's trip to Punggol: which station, which exit, how far", () => {
    const start = trailStart('Punggol Promenade Nature Walk')!;
    expect(start.station).toBe('Punggol Coast');
    expect(fromStation(start)).toBe('Exit 2, about 7 min walk');
  });

  it('names the ride after the station when it is too far to walk', () => {
    expect(fromStation(trailStart('Changi Beach Park')!)).toBe('then bus 29 to Changi Village');
  });
});

describe('Google Maps links', () => {
  const query = (url: string) => new URL(url).searchParams;

  it('go from wherever the phone is to our exact start', () => {
    const url = startUrl(trailStart('Punggol Promenade Nature Walk')!);
    expect(url.startsWith('https://www.google.com/maps/dir/?api=1&')).toBe(true);
    expect(query(url).get('destination')).toBe('1.41611,103.91415');
    expect(query(url).has('origin')).toBe(false);
    expect(query(url).has('travelmode')).toBe(false);
  });

  it('can ask for a walk', () => {
    expect(query(directionsUrl({ lat: 1.27, lng: 103.8 }, true)).get('travelmode')).toBe('walking');
  });
});
