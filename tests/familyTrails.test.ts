import { describe, expect, it } from 'vitest';
import {
  countTrailFacts,
  formatDuration,
  isFamilyFriendly,
  pickFamilyTrails,
} from '@/lib/familyTrails';
import type { TrailMeta } from '@/types/trail';
import { makeTrail } from './fixtures';

function meta(overrides: Partial<TrailMeta> = {}): TrailMeta {
  return {
    imageUrl: '/assets/img/test.jpeg',
    trailGuideUrl: '',
    headerSubtext: '',
    extraPills: [],
    ...overrides,
  };
}

const easyWalk = {
  difficulty: 'Basic',
  casualWalk: true,
  toilets: true,
  lengthKm: 2,
};

describe('isFamilyFriendly', () => {
  it('accepts a basic, short, open walk with toilets and a photo', () => {
    expect(isFamilyFriendly(makeTrail(easyWalk), meta())).toBe(true);
  });

  it.each([
    ['not basic', { difficulty: 'Intermediate' }],
    ['no toilets', { toilets: false }],
    ['not a casual walk', { casualWalk: false }],
    ['too long', { lengthKm: 13 }],
    ['unknown length', { lengthKm: null }],
    ['inactive', { isActive: false }],
    ['has a closure', { closureReason: 'Slope failure' }],
  ])('rejects a trail that is %s', (_label, overrides) => {
    expect(isFamilyFriendly(makeTrail({ ...easyWalk, ...overrides }), meta())).toBe(false);
  });

  it('rejects a trail while NParks lists a closure on it', () => {
    const ecp = makeTrail({ ...easyWalk, name: 'East Coast Park' });
    // Area D footpath closed 10 Dec 2026 to 4 Feb 2027; Area F beachfront to 31 Mar 2027; Area C beachfront to 31 Oct 2027.
    expect(isFamilyFriendly(ecp, meta(), new Date('2026-12-26T04:00:00Z'))).toBe(false);
    expect(isFamilyFriendly(ecp, meta(), new Date('2027-03-01T04:00:00Z'))).toBe(false);
    expect(isFamilyFriendly(ecp, meta(), new Date('2027-10-31T04:00:00Z'))).toBe(false);
    expect(isFamilyFriendly(ecp, meta(), new Date('2027-11-01T04:00:00Z'))).toBe(true);
  });

  it('rejects a trail whose own page says it may not suit young children', () => {
    const caution = { text: 'Rugged in parts.', sourceUrl: 'https://example.com', checked: '2026-12' };
    expect(isFamilyFriendly(makeTrail(easyWalk), meta({ caution }))).toBe(false);
  });

  it('rejects trails without a real photo', () => {
    expect(isFamilyFriendly(makeTrail(easyWalk), meta({ imageUrl: '/assets/img/placeholder.jpeg' }))).toBe(false);
    expect(isFamilyFriendly(makeTrail(easyWalk), undefined)).toBe(false);
  });
});

describe('formatDuration', () => {
  it.each([
    [1.5, '1h 30min'],
    [0.5, '30min'],
    [2, '2h'],
    [2.17, '2h 10min'],
    [12, '12h'],
    [50, 'Several days'],
  ])('formats %s hours as %s', (hours, expected) => {
    expect(formatDuration(hours)).toBe(expected);
  });

  it('returns null when there is no estimate', () => {
    expect(formatDuration(null)).toBeNull();
    expect(formatDuration(0)).toBeNull();
  });
});

describe('pickFamilyTrails', () => {
  const trails = [
    makeTrail({ ...easyWalk, id: 1, name: 'Long shaded', lengthKm: 6, shelters: true }),
    makeTrail({ ...easyWalk, id: 2, name: 'Short open', lengthKm: 1, shelters: false }),
    makeTrail({ ...easyWalk, id: 3, name: 'Short shaded', lengthKm: 2, shelters: true, nearestMRT: 'Bukit Gombak MRT' }),
    makeTrail({ id: 4, name: 'All day', difficulty: 'Advanced', lengthKm: 20 }),
  ];
  const metaByName = Object.fromEntries(trails.map(t => [t.name, meta({ imageUrl: `/img/${t.id}.jpeg` })]));

  it('puts sheltered trails first, then shorter ones', () => {
    expect(pickFamilyTrails(trails, metaByName).map(t => t.id)).toEqual([3, 1, 2]);
  });

  it('puts stroller-friendly trails ahead of sheltered ones', () => {
    const stroller = makeTrail({ ...easyWalk, id: 5, name: 'Stroller', lengthKm: 5, wheelchairAccess: true });
    const picks = pickFamilyTrails([...trails, stroller], { ...metaByName, Stroller: meta() });
    expect(picks.map(t => t.id)).toEqual([5, 3, 1]);
  });

  it('never picks a trail with a section closed today', () => {
    const buloh = makeTrail({ ...easyWalk, id: 6, name: 'Sungei Buloh Wetland Reserve', wheelchairAccess: true });
    const pick = (day: string) =>
      pickFamilyTrails([buloh], { [buloh.name]: meta() }, 3, new Date(`${day}T04:00:00Z`)).map(t => t.id);
    expect(pick('2026-12-26')).toEqual([]);
    expect(pick('2027-03-01')).toEqual([6]);
  });

  it('respects the limit', () => {
    expect(pickFamilyTrails(trails, metaByName, 1)).toHaveLength(1);
  });

  it('carries the fields the card shows', () => {
    const [first] = pickFamilyTrails(trails, metaByName);
    expect(first).toMatchObject({
      name: 'Short shaded',
      imageUrl: '/img/3.jpeg',
      nearestMRT: 'Bukit Gombak MRT',
      toilets: true,
      shelters: true,
      stepFree: false,
    });
  });
});

describe('countTrailFacts', () => {
  it('counts what parents ask about', () => {
    const facts = countTrailFacts([
      makeTrail({ toilets: true, wheelchairAccess: true, nearestMRT: 'Punggol MRT' }),
      makeTrail({ dogFriendly: true, nearestMRT: '  ' }),
      makeTrail({ toilets: true, closureReason: 'Works' }),
    ], new Date('2026-12-26T04:00:00Z'));
    expect(facts).toEqual({
      total: 3,
      withToilets: 2,
      stepFree: 1,
      dogFriendly: 1,
      withMRT: 1,
      withClosures: 1,
    });
  });

  it('counts trails with an NParks closure, but not works alone', () => {
    const now = new Date('2026-12-26T04:00:00Z');
    const facts = countTrailFacts([
      makeTrail({ name: 'Rail Corridor' }),
      makeTrail({ name: 'Bukit Timah Nature Reserve' }),
      makeTrail({ name: 'Test Trail' }),
    ], now);
    expect(facts.withClosures).toBe(1);
  });
});
