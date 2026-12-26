import { describe, expect, it } from 'vitest';
import {
  connectedParts, exitsFrom, formatMetres, mainWalk, mrtAccess, nearestJoin, walkMinutes, type MrtExit,
} from '@/lib/mrtAccess';
import { walkingUrl } from '@/lib/trailNavigation';
import { buildExits, diffExits, exitLabel, stationName, unknownStationCodes } from '../scripts/opendata/transform.mjs';
import type { Position } from '@/lib/geo';

const M = 1 / 111_320; // one metre in degrees
const BASE: Position = [103.85, 1.35];
const at = (east: number, north: number): Position => [BASE[0] + east * M, BASE[1] + north * M];
const exit = (station: string, code: string, east: number, north: number): MrtExit => {
  const [lng, lat] = at(east, north);
  return { station, exit: code, lng, lat };
};

// A trail running 1 km east-west along BASE.
const trail = { lines: [[at(0, 0), at(1000, 0)]], pin: null };

describe('nearestJoin', () => {
  it('finds the closest point along a segment, not just a vertex', () => {
    const join = nearestJoin(at(500, 200), trail.lines, null)!;
    expect(join.metres).toBeCloseTo(200, 0);
    expect(join.at[0]).toBeCloseTo(at(500, 0)[0], 6);
  });

  it('falls back to the pin when the trail has no lines', () => {
    const join = nearestJoin(at(0, 300), [], { lat: BASE[1], lng: BASE[0] })!;
    expect(join.metres).toBeCloseTo(300, 0);
  });

  it('gives nothing with neither lines nor a pin', () => {
    expect(nearestJoin(at(0, 0), [], null)).toBeNull();
  });
});

describe('mrtAccess', () => {
  const exits = [
    exit('Bishan MRT Station', 'Exit A', 500, 400),
    exit('Bishan MRT Station', 'Exit B', 500, 250), // closer exit, same station
    exit('Marymount MRT Station', 'Exit 1', 1200, 600),
    exit('Far Away MRT Station', 'Exit A', 500, 3000),
  ];

  it('lists each nearby station once, with its exit nearest the trail, nearest first', () => {
    const result = mrtAccess(exits, trail);
    expect(result.map(r => `${r.station} ${r.exit}`)).toEqual([
      'Bishan MRT Station Exit B',
      'Marymount MRT Station Exit 1',
    ]);
    expect(result[0].metres).toBe(250);
    expect(result[0].join.lng).toBeCloseTo(at(500, 0)[0], 5);
  });

  it('leaves out stations too far to walk', () => {
    expect(mrtAccess(exits, trail).map(r => r.station)).not.toContain('Far Away MRT Station');
    expect(mrtAccess(exits, trail, { maxMetres: 100, stations: 2 })).toEqual([]);
  });

  it('lists at most the number of stations asked for', () => {
    expect(mrtAccess(exits, trail, { maxMetres: 5000, stations: 1 })).toHaveLength(1);
  });
});

describe('the main walk', () => {
  // A 1 km trail along BASE, a branch meeting it in a T, a piece 60 m off its
  // east end (a gap in the data), and a 20 m stub 300 m north (Bukit Timah's
  // Hillview boardwalk, in miniature).
  const main = [at(0, 0), at(1000, 0)];
  const branch = [at(500, 10), at(500, 400)];
  const gapPiece = [at(1060, 0), at(1300, 0)];
  const stub = [at(200, 300), at(220, 300)];

  it('groups lines that meet, T-junctions included, longest first', () => {
    const parts = connectedParts([stub, main, branch, gapPiece]);
    expect(parts.map(p => Math.round(p.metres))).toEqual([1390, 240, 20]);
  });

  it('keeps pieces a data gap away and drops short pieces mapped off on their own', () => {
    const walk = mainWalk([stub, main, branch, gapPiece]);
    expect(walk).toContain(gapPiece);
    expect(walk).not.toContain(stub);
  });

  it('keeps both halves of a corridor mapped in two long pieces', () => {
    const far = [at(0, 5000), at(600, 5000)];
    expect(mainWalk([main, far])).toEqual([main, far]);
  });

  it('walks from a station by a stray piece to the main walk instead', () => {
    const station = exit('Hillview MRT Station', 'Exit A', 210, 400); // 100 m from the stub, 400 m from the trail
    const [result] = mrtAccess([station], { lines: [main, stub], pin: null });
    expect(result.metres).toBe(400);
    expect(result.join.lat).toBeCloseTo(BASE[1], 5);
  });
});

describe('walking to a park entrance', () => {
  const line = [[at(0, 0), at(2000, 0)]];
  const gate = (east: number, north: number) => { const [lng, lat] = at(east, north); return { lng, lat }; };

  it('leads to an entrance on the trail when it is only a little further than the path', () => {
    const [result] = mrtAccess([exit('Near MRT Station', 'Exit A', 500, 200)], { lines: line, pin: null, entrances: [gate(700, 10)] });
    expect(result.via).toBe('entrance');
    expect(result.metres).toBe(276); // to the gate (200 m east, 190 m south), not the 200 m to the path
    expect(result.join.lng).toBeCloseTo(at(700, 10)[0], 5);
  });

  it('picks the nearest of several entrances', () => {
    const [result] = mrtAccess([exit('Near MRT Station', 'Exit A', 500, 200)], {
      lines: line, pin: null, entrances: [gate(800, 0), gate(600, 0)],
    });
    expect(result.join.lng).toBeCloseTo(at(600, 0)[0], 5);
  });

  it('joins the path when the nearest entrance is a long way round', () => {
    const [result] = mrtAccess([exit('Far End MRT Station', 'Exit B', 1800, 200)], { lines: line, pin: null, entrances: [gate(100, 0)] });
    expect(result.via).toBe('path');
    expect(result.metres).toBe(200);
  });

  it('ignores entrances that are not on the trail', () => {
    const [result] = mrtAccess([exit('Near MRT Station', 'Exit A', 500, 200)], { lines: line, pin: null, entrances: [gate(500, 150)] });
    expect(result.via).toBe('path');
  });

  it('joins the path on a trail with no entrances mapped', () => {
    const [result] = mrtAccess([exit('Bishan MRT Station', 'Exit A', 100, 200)], { lines: line, pin: null });
    expect(result.via).toBe('path');
  });
});

describe('walk estimates', () => {
  it('allows for winding streets and rounds up', () => {
    expect(walkMinutes(0)).toBe(1);
    expect(walkMinutes(300)).toBe(6); // 300 m x 1.3 / 75 m a minute = 5.2
  });

  it('formats distances', () => {
    expect(formatMetres(348)).toBe('350 m');
    expect(formatMetres(1234)).toBe('1.2 km');
  });

  it('hands the walk from the exit to the join point to Google Maps', () => {
    const url = new URL(walkingUrl({ lat: 1.35, lng: 103.85 }, { lat: 1.351, lng: 103.851 }));
    expect(url.searchParams.get('origin')).toBe('1.35,103.85');
    expect(url.searchParams.get('destination')).toBe('1.351,103.851');
    expect(url.searchParams.get('travelmode')).toBe('walking');
  });
});

describe('buildExits (LTA MRT Station Exit)', () => {
  const raw = {
    type: 'FeatureCollection',
    features: [
      { type: 'Feature', properties: { STATION_NA: 'BISHAN MRT STATION', EXIT_CODE: 'Exit B' }, geometry: { type: 'Point', coordinates: [103.8481, 1.3512] } },
      { type: 'Feature', properties: { STATION_NA: 'BISHAN MRT STATION', EXIT_CODE: 'A' }, geometry: { type: 'Point', coordinates: [103.8484, 1.3508, 0] } },
      // KML-style export: fields in a Description table.
      { type: 'Feature', properties: { Description: '<th>STATION_NA</th><td>SENGKANG LRT STATION</td><th>EXIT_CODE</th><td>Exit 2</td>' }, geometry: { type: 'Point', coordinates: [103.8955, 1.3917] } },
      { type: 'Feature', properties: { STATION_NA: 'NOWHERE', EXIT_CODE: 'A' }, geometry: { type: 'Point', coordinates: [0, 0] } },
      { type: 'Feature', properties: { STATION_NA: '', EXIT_CODE: 'A' }, geometry: { type: 'Point', coordinates: [103.8, 1.3] } },
    ],
  };
  const built = buildExits(raw);

  it('names stations and exits, sorted, dropping rows outside Singapore or without a station', () => {
    expect(built.features.map(f => [f.properties.station, f.properties.exit])).toEqual([
      ['Bishan MRT Station', 'Exit A'],
      ['Bishan MRT Station', 'Exit B'],
      ['Sengkang LRT Station', 'Exit 2'],
    ]);
    expect(built.features[0].geometry.coordinates).toEqual([103.8484, 1.3508]);
  });

  it('round-trips into the app', () => {
    expect(exitsFrom(built as never).map(e => e.station)).toHaveLength(3);
  });

  it('tidies names and codes', () => {
    expect(stationName('  DHOBY GHAUT MRT STATION ')).toBe('Dhoby Ghaut MRT Station');
    expect(exitLabel('EXIT C')).toBe('Exit C');
  });

  it('names stations LTA lists only by code, and flags codes it does not know', () => {
    expect(stationName('DT4')).toBe('Hume MRT Station');
    expect(stationName('DT37 / TE31')).toBe('Sungei Bedok MRT Station');
    expect(stationName('XX99')).toBe('XX99 station');
    const odd = buildExits({ type: 'FeatureCollection', features: [
      { type: 'Feature', properties: { STATION_NA: 'XX99', EXIT_CODE: '1' }, geometry: { type: 'Point', coordinates: [103.8, 1.3] } },
      { type: 'Feature', properties: { STATION_NA: 'NE18', EXIT_CODE: '1' }, geometry: { type: 'Point', coordinates: [103.9, 1.4] } },
    ] });
    expect(unknownStationCodes(odd)).toEqual(['XX99 station']);
    expect(exitLabel('')).toBe('');
  });

  it('reports added and removed exits for the pull request', () => {
    const fewer = { ...built, features: built.features.slice(1) };
    expect(diffExits(fewer, built)).toMatchObject({ added: ['Bishan MRT Station Exit A'], removed: [], unit: 'Exits' });
  });
});

describe('Kent Ridge Park pin', () => {
  it('sits on the park, not by the hospital to the west', async () => {
    const { trailPin } = await import('@/lib/trailNavigation');
    expect(trailPin('Kent Ridge Park', { lat: 1.2895, lng: 103.7827 })).toEqual({ lat: 1.28858, lng: 103.78688 });
  });
});
