import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { trailAmenities } from '@/lib/facilities';
import { trailMetadata } from '@/lib/trailMetadata';
import { makeTrail } from './fixtures';

type Args = Parameters<typeof trailAmenities>;

const labels = (...args: Args) => {
  const { available, missing, unrecorded } = trailAmenities(...args);
  return [available.map(f => f.label), missing.map(f => f.no), unrecorded.map(f => f.label)];
};

describe('trailAmenities', () => {
  it('tells there, not there and not checked apart', () => {
    expect(labels(makeTrail({ toilets: true, dogFriendly: false }), null)).toEqual([
      ['Toilets'],
      ['No dogs'],
      ['Shelters', 'Wheelchair access'],
    ]);
  });

  it('counts a facility on the map near the path as there', () => {
    const counts = { toilet: 1, water: 2, shelter: 3, playground: 0 };
    expect(labels(makeTrail({ shelters: false }), counts)).toEqual([
      ['Toilets', 'Shelters'],
      [],
      ['Dogs allowed', 'Wheelchair access'],
    ]);
  });
});

/** Trail names a statement in a migration sets, from its IN (...) or = '...'. */
function namesSet(sql: string, assignment: string): string[] {
  return sql
    .replace(/--.*$/gm, '')
    .split(';')
    .filter(statement => statement.includes(assignment) && statement.includes('"name"'))
    .flatMap(statement => [...statement.slice(statement.indexOf('"name"')).matchAll(/'([^']+)'/g)].map(m => m[1]));
}

describe('the answers in the migration', () => {
  const sql = readFileSync('prisma/migrations/20261227030000_facility_answers/migration.sql', 'utf8');
  const docs = readFileSync('docs/facilities.md', 'utf8');
  const names = ['"dogFriendly" = false', '"dogFriendly" = true', '"wheelchairAccess" = false', '"wheelchairAccess" = true']
    .flatMap(assignment => namesSet(sql, assignment));

  it('are for trails we have', () => {
    expect(names).toHaveLength(18);
    for (const name of names) expect(Object.keys(trailMetadata)).toContain(name);
  });

  it('each have a source in docs/facilities.md', () => {
    for (const name of names) expect(docs).toContain(name.replace(', Mt Faber Park', ''));
  });
});
