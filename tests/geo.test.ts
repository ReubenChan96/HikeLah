import { describe, expect, it } from 'vitest';
import { boundsCentre, boundsOf, dropRepeats, roundPosition, simplifyLine, type Position } from '@/lib/geo';

describe('simplifyLine', () => {
  it('drops points that sit on a straight line', () => {
    const line: Position[] = [
      [103.8, 1.3],
      [103.80001, 1.30001],
      [103.80002, 1.30002],
      [103.8001, 1.3001],
    ];
    expect(simplifyLine(line, 0.00003)).toEqual([line[0], line[3]]);
  });

  it('keeps corners bigger than the tolerance', () => {
    const line: Position[] = [
      [103.8, 1.3],
      [103.801, 1.301],
      [103.802, 1.3],
    ];
    expect(simplifyLine(line, 0.00003)).toEqual(line);
  });

  it('leaves two-point lines alone', () => {
    const line: Position[] = [
      [103.8, 1.3],
      [103.8, 1.3],
    ];
    expect(simplifyLine(line, 1)).toBe(line);
  });
});

describe('roundPosition', () => {
  it('rounds to 5 decimal places', () => {
    expect(roundPosition([103.8123456, 1.2987654])).toEqual([103.81235, 1.29877]);
  });
});

describe('boundsOf', () => {
  it('finds the box around the points', () => {
    const b = boundsOf([
      [103.8, 1.3],
      [103.9, 1.2],
      [103.85, 1.35],
    ]);
    expect(b).toEqual({ south: 1.2, west: 103.8, north: 1.35, east: 103.9 });
    expect(boundsCentre(b!)).toEqual({ lat: 1.275, lng: 103.85 });
  });

  it('returns null for no points', () => {
    expect(boundsOf([])).toBeNull();
  });
});

describe('dropRepeats', () => {
  it('removes points that repeat the one before', () => {
    const p: Position = [103.8, 1.3];
    const q: Position = [103.9, 1.3];
    expect(dropRepeats([p, p, q, q, p])).toEqual([p, q, p]);
  });
});
