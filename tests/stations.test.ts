import { describe, expect, it } from 'vitest';
import { LINES, lineOf, STATION_CODES, stationLabel } from '@/lib/stations';
import { contrast } from './colour';

describe('station tags', () => {
  it('know the line of every code', () => {
    for (const code of Object.values(STATION_CODES).flat()) expect(lineOf(code), code).toBeDefined();
  });

  it('can be read on every line colour', () => {
    for (const { name, colour, text } of Object.values(LINES)) expect(contrast(colour, text), name).toBeGreaterThanOrEqual(4.5);
  });

  it('name the code and the station together', () => {
    expect(stationLabel('HarbourFront')).toBe('NE1 CC29 HarbourFront');
  });
});
