import { describe, expect, it } from 'vitest';
import { loadRoutes, loadTracks } from '@/lib/pathSource';
import { distanceToTrailKm } from '@/lib/nearbyAttractions';
import { ROUTES } from '@/lib/routes';
import { knownLines } from '@/lib/trailShape';
import { linkTrailTracks } from '@/lib/trailTracks';
import { FAR_KM, parseWalk, pinFades, positionState, positionWords, STILL_OPEN_MS, stillOpenDue, type Fix } from '@/lib/walk';

const NOW = Date.UTC(2026, 11, 28, 2, 0, 0);
const HOUR = 60 * 60 * 1000;
const fix = (over: Partial<Fix> = {}): Fix => ({ lat: 1.35, lng: 103.82, accuracy: 8, at: NOW, ...over });
const words = (f: Fix | null, { off = false, awayKm = 0 as number | null, now = NOW } = {}) =>
  positionWords(positionState(f, off, awayKm, FAR_KM.line, now));

describe('coming back to a walk', () => {
  const stored = (over: object = {}) => JSON.stringify({ trail: 'Rail Corridor', startedAt: NOW - HOUR, counted: false, ...over });

  it('picks up the walk after the phone reloads the page', () => {
    expect(parseWalk(stored(), NOW)).toEqual({ trail: 'Rail Corridor', startedAt: NOW - HOUR, counted: false });
    expect(parseWalk(stored({ counted: true }), NOW)?.counted).toBe(true);
  });

  it("doesn't bring back yesterday's walk, or anything it can't read", () => {
    expect(parseWalk(stored({ startedAt: NOW - 24 * HOUR }), NOW)).toBeNull();
    expect(parseWalk(stored({ startedAt: NOW + HOUR }), NOW)).toBeNull();
    expect(parseWalk(stored({ trail: 7 }), NOW)).toBeNull();
    expect(parseWalk('not json', NOW)).toBeNull();
    expect(parseWalk('null', NOW)).toBeNull();
    expect(parseWalk(null, NOW)).toBeNull();
  });
});

describe('counting a walk that is still open', () => {
  const walk = { trail: 'Rail Corridor', startedAt: NOW, counted: false };

  it('waits ten minutes, then counts once', () => {
    expect(stillOpenDue(walk, NOW + STILL_OPEN_MS - 1)).toBe(false);
    expect(stillOpenDue(walk, NOW + STILL_OPEN_MS)).toBe(true);
    expect(stillOpenDue({ ...walk, counted: true }, NOW + STILL_OPEN_MS)).toBe(false);
  });
});

describe('what the bar says about the pin', () => {
  it('says how sure the phone is, and never claims more than it does', () => {
    expect(words(fix({ accuracy: 8 }))).toBe('Within about 10 m');
    expect(words(fix({ accuracy: 2 }))).toBe('Within about 5 m');
    expect(words(fix({ accuracy: 31 }))).toBe('Rough guess, within about 35 m');
    expect(words(fix({ accuracy: 110 }))).toBe('Rough guess, within about 150 m');
    expect(words(fix({ accuracy: 1420 }))).toBe('Rough guess, within about 1.5 km');
  });

  it('admits when it has nothing, or nothing new', () => {
    expect(words(null)).toBe('Finding you');
    expect(words(null, { off: true })).toMatch(/^Location is off/);
    expect(words(fix(), { now: NOW + 60_000 })).toBe('Within about 10 m');
    expect(words(fix(), { now: NOW + 3.5 * 60_000 })).toBe('Last seen 3 min ago');
  });

  it("tells someone at home how far away the trail is, but not when it can't be sure", () => {
    expect(words(fix(), { awayKm: 6.24 })).toBe("You're 6.2 km from the trail on our map");
    expect(words(fix(), { awayKm: 1.9 })).toBe('Within about 10 m');
    // A phone that's only sure to 3 km might be on the trail.
    expect(words(fix({ accuracy: 3000 }), { awayKm: 4 })).toMatch(/^Rough guess/);
    // The trail's line is still loading.
    expect(words(fix(), { awayKm: null })).toBe('Within about 10 m');
  });

  it('fades the pin when it could be on the wrong path', () => {
    expect(pinFades({ kind: 'sure', metres: 30 })).toBe(false);
    expect(pinFades({ kind: 'rough', metres: 31 })).toBe(true);
    expect(pinFades({ kind: 'stale', minutes: 1 })).toBe(true);
  });
});

describe('telling whether someone is at the trail', () => {
  it('never sends a walker on one of our walks back to the start', async () => {
    const tracks = linkTrailTracks(await loadTracks());
    const routes = await loadRoutes();
    for (const { id, trail, stops } of ROUTES) {
      const lines = knownLines(trail, tracks, routes);
      const furthest = Math.max(...stops.map(({ at: [lng, lat] }) => distanceToTrailKm({ lat, lng }, { lines, pin: null })));
      expect(furthest, id).toBeLessThan(FAR_KM.line);
    }
  });
});
