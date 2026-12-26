import { describe, expect, it } from 'vitest';
import { filterLabel, filterTrails, knownFilters } from '@/lib/filters';
import { makeCard } from './fixtures';

const trails = [
  makeCard(1, 'region-north type-park trail-forest'),
  makeCard(2, 'region-north type-connector trail-walk'),
  makeCard(3, 'region-east type-park trail-walk'),
  makeCard(4, 'region-west type-challenge trail-forest'),
];

const ids = (list: { trailId: number }[]) => list.map(t => t.trailId);

describe('filterTrails', () => {
  it('returns every trail when no filter is on', () => {
    expect(filterTrails(trails, [])).toBe(trails);
  });

  it('widens results within one group (OR)', () => {
    expect(ids(filterTrails(trails, ['region-north', 'region-east']))).toEqual([1, 2, 3]);
  });

  it('narrows results across groups (AND)', () => {
    expect(ids(filterTrails(trails, ['region-north', 'type-park']))).toEqual([1]);
  });

  it('combines OR within groups and AND across them', () => {
    expect(ids(filterTrails(trails, ['region-north', 'region-east', 'trail-walk']))).toEqual([2, 3]);
  });

  it('filters by level as its own group', () => {
    const withLevel = [makeCard(1, 'region-north level-basic'), makeCard(2, 'region-north level-advanced')];
    expect(ids(filterTrails(withLevel, ['level-basic', 'region-north']))).toEqual([1]);
  });

  it('returns nothing when no trail matches every group', () => {
    expect(filterTrails(trails, ['region-west', 'type-park'])).toEqual([]);
  });
});

describe('filterLabel', () => {
  it('finds the label for a filter value', () => {
    expect(filterLabel('trail-forest')).toBe('Off-road');
  });

  it('falls back to the raw value', () => {
    expect(filterLabel('unknown')).toBe('unknown');
  });
});

describe('knownFilters', () => {
  it('drops unknown values and duplicates from a shared link', () => {
    expect(knownFilters(['region-north', 'nonsense', 'region-north', 'level-basic'])).toEqual([
      'region-north',
      'level-basic',
    ]);
  });

  it('opens links shared before the levels were renamed', () => {
    expect(knownFilters(['difficulty-easy', 'level-basic', 'difficulty-hard'])).toEqual(['level-basic', 'level-advanced']);
  });
});
