import { describe, expect, it } from 'vitest';
import { LEVELS, levelOf } from '@/lib/levels';

describe('levelOf', () => {
  it.each([
    ['Basic', 'basic'],
    [' intermediate ', 'intermediate'],
    ['ADVANCED', 'advanced'],
  ])('reads %s', (stored, level) => {
    expect(levelOf(stored)).toBe(level);
  });

  it('reads the names used before December 2026', () => {
    expect(['Easy', 'Moderate', 'Hard'].map(levelOf)).toEqual(['basic', 'intermediate', 'advanced']);
  });

  it('has no level for an empty or unknown value', () => {
    expect([null, '', 'Tricky'].map(levelOf)).toEqual([null, null, null]);
  });
});

describe('LEVELS', () => {
  it("never says a Basic trail suits kids: the level only measures time and ground", () => {
    expect(LEVELS.basic.means).not.toMatch(/kid|child|famil|toddler/i);
  });
});
