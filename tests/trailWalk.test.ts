import { describe, expect, it } from 'vitest';
import type { RouteSummary } from '@/lib/buildRoutes';
import { CLOSURES } from '@/lib/closures';
import { ROUTES } from '@/lib/routes';
import { formatKm, isAtStart, walkAhead, walkStops, walkSummary } from '@/lib/trailWalk';

const route = (shape: RouteSummary['shape'], stops: [string, number][], km: number): RouteSummary => ({
  id: 'r',
  trail: 'T',
  name: 'Walk',
  shape,
  km,
  bridgedMetres: 0,
  maxSnapMetres: 0,
  osm: false,
  stops: stops.map(([name, at]) => ({ name, km: at, at: [103.8, 1.3] })),
});

const oneWay = route('one-way', [['Hill', 0], ['Bridge', 0.74], ['Park', 5.56]], 5.56);
const thereAndBack = route('out-and-back', [['Gate', 0], ['Tower', 1.2]], 2.4);
const loop = route('loop', [['Jetty', 0], ['Summit', 1.5]], 4);

describe('walkSummary', () => {
  it('says how far and where to, for each kind of walk', () => {
    expect(walkSummary(oneWay)).toBe('5.6 km one way to Park.');
    expect(walkSummary(thereAndBack)).toBe('2.4 km there and back, turning at Tower.');
    expect(walkSummary(loop)).toBe('4 km loop from Jetty, back to where you start.');
  });
});

describe('a one-way walk whose main start is part-way along', () => {
  const midway = { ...oneWay, stops: oneWay.stops.map((s, i) => (i === 1 ? { ...s, start: true as const } : s)) };

  it('names both ends beside the whole length', () => {
    expect(walkSummary(midway)).toBe('5.6 km one way from Hill to Park.');
  });

  it('counts only what is left from the start', () => {
    expect(walkAhead(midway)).toBe('4.8 km to Park');
    expect(walkAhead(oneWay)).toBe('5.6 km to Park');
  });
});

describe('walkAhead', () => {
  it('says how far, or to follow the signs without a route', () => {
    expect(walkAhead(thereAndBack)).toBe('2.4 km there and back');
    expect(walkAhead(loop)).toBe('4 km loop');
    expect(walkAhead(null)).toBe('Follow the trail signs on the ground');
  });
});

describe('walkStops', () => {
  it('counts the distance along the walk', () => {
    expect(walkStops(oneWay).map(s => [s.name, s.distance, s.end])).toEqual([
      ['Hill', 'Start', true],
      ['Bridge', '0.7 km', false],
      ['Park', '5.6 km', true],
    ]);
  });

  it('marks the turn of a there-and-back walk, and brings a loop home', () => {
    expect(walkStops(thereAndBack)[1].note).toBe('Turn back here');
    const stops = walkStops(loop);
    expect(stops).toHaveLength(3);
    expect(stops[1].end).toBe(false);
    expect([stops[2].name, stops[2].distance, stops[2].end]).toEqual(['Jetty', '4 km', true]);
  });

  it('marks a closure only on the stops its notice names', () => {
    const stops = walkStops(oneWay, [{ what: 'The path below the Bridge is closed.' }]);
    expect(stops.map(s => s.closed)).toEqual([false, true, false]);
  });

  it('finds the Forest Walk closure on the Southern Ridges', () => {
    const definition = ROUTES.find(r => r.id === 'southern-ridges')!;
    const named = route('one-way', definition.stops.map((s, i) => [s.name!, i]), 5.6);
    const closures = CLOSURES.filter(c => c.trails.includes('Southern Ridges'));
    const forestWalk = walkStops(named, closures).find(s => s.name === 'Forest Walk')!;
    expect(forestWalk.closed).toBe(closures.some(c => c.what.includes('Forest Walk')));
  });
});

describe('formatKm', () => {
  it('drops a zero decimal', () => {
    expect(formatKm(12.04)).toBe('12 km');
    expect(formatKm(0.74)).toBe('0.7 km');
  });
});

describe('isAtStart', () => {
  const start = { lat: 1.2719, lng: 103.8193 };
  it('is true close to the start and false further off or unknown', () => {
    expect(isAtStart({ lat: 1.2735, lng: 103.8193 }, start)).toBe(true);
    expect(isAtStart({ lat: 1.2805, lng: 103.7925 }, start)).toBe(false);
    expect(isAtStart(null, start)).toBe(false);
    expect(isAtStart(start, null)).toBe(false);
  });
});

describe('when the trace is off', () => {
  it('leaves the length out of the summary', () => {
    expect(walkSummary(oneWay, false)).toBe('One way to Park.');
    expect(walkSummary(loop, false)).toBe('Loop from Jetty, back to where you start.');
    expect(walkAhead(oneWay, false)).toBe('On to Park');
    expect(walkAhead(loop, false)).toBe('A loop, back to here');
  });

  it('leaves the stop distances out but keeps Start', () => {
    const stops = walkStops(loop, [], false);
    expect(stops[0].distance).toBe('Start');
    expect(stops.slice(1).every(s => s.distance === '')).toBe(true);
  });
});
