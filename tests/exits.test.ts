import { describe, expect, it } from 'vitest';
import { buildExits, diffExits, exitLabel, stationName, unknownStationCodes } from '../scripts/opendata/transform.mjs';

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
