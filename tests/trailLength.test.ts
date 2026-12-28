import { describe, expect, it } from 'vitest';
import { routeLengthTrusted, routeLengths, trailLengthKm } from '@/lib/trailLength';

describe('trailLengthKm', () => {
  it('keeps the published length for a trail with no route', () => {
    expect(trailLengthKm({ name: 'No such trail', lengthKm: 4.3 })).toBe(4.3);
  });

  it('shows the traced length when it is within 10%, like Coast to Coast', () => {
    expect(trailLengthKm({ name: 'Coast to Coast Trail', lengthKm: 36 })).toBe(Math.round(routeLengths['Coast to Coast Trail'] * 10) / 10);
  });

  it('rounds a traced length to one decimal', () => {
    expect(trailLengthKm({ name: 'Round Island Park Connector', lengthKm: 75 })).toBe(75);
    expect(String(trailLengthKm({ name: 'Coast to Coast Trail', lengthKm: 36 }))).toMatch(/^\d+(\.\d)?$/);
  });

  it('keeps the published length when the trace is far off, like Bedok Reservoir', () => {
    expect(trailLengthKm({ name: 'Bedok Reservoir Park', lengthKm: 4.3 })).toBe(4.3);
  });

  it('trusts a trace when there is no published length', () => {
    expect(routeLengthTrusted(null, 5)).toBe(true);
    expect(routeLengthTrusted(4.3, 5.5)).toBe(false);
  });
});
