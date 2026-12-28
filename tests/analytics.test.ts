import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const posthog = vi.hoisted(() => ({
  __loaded: true,
  optedOut: false,
  capture: vi.fn(),
  opt_in_capturing: vi.fn(),
  opt_out_capturing: vi.fn(),
  has_opted_out_capturing: vi.fn(),
}));
vi.mock('posthog-js', () => ({ default: posthog }));

import { countingState, isLiveSite, POSTHOG_OPTIONS, setCounting, track } from '@/lib/analytics';

beforeEach(() => {
  posthog.__loaded = true;
  posthog.optedOut = false;
  posthog.has_opted_out_capturing.mockImplementation(() => posthog.optedOut);
  posthog.opt_in_capturing.mockImplementation(() => void (posthog.optedOut = false));
  posthog.opt_out_capturing.mockImplementation(() => void (posthog.optedOut = true));
});
afterEach(() => vi.clearAllMocks());

describe('isLiveSite', () => {
  const live = 'https://hikelah.vercel.app';

  it('counts the real site only', () => {
    expect(isLiveSite('hikelah.vercel.app', live)).toBe(true);
    expect(isLiveSite('hike-lah-git-some-branch-reuben.vercel.app', live)).toBe(false);
    expect(isLiveSite('localhost:3000', live)).toBe(false);
  });

  it('follows the site to a new domain', () => {
    expect(isLiveSite('trails.example', 'https://trails.example')).toBe(true);
    expect(isLiveSite('hikelah.vercel.app', 'https://trails.example')).toBe(false);
  });
});

describe('track', () => {
  it('sends a named event when PostHog is running', () => {
    track('directions_opened', { trail: 'Rail Corridor', to: 'other_start' });
    expect(posthog.capture).toHaveBeenCalledWith('directions_opened', { trail: 'Rail Corridor', to: 'other_start' });
  });

  it('only prints it when PostHog is off, as on a preview', () => {
    posthog.__loaded = false;
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});
    track('trail_opened', { trail: 'Rail Corridor' });
    expect(posthog.capture).not.toHaveBeenCalled();
    expect(debug).toHaveBeenCalledWith('[analytics, not sent]', 'trail_opened', { trail: 'Rail Corridor' });
    debug.mockRestore();
  });
});

describe('the choice not to be counted', () => {
  it('turns counting off and on again', () => {
    expect(countingState()).toBe('on');
    expect(setCounting(false)).toBe('off');
    expect(setCounting(true)).toBe('on');
  });

  it('is unavailable when PostHog is off', () => {
    posthog.__loaded = false;
    expect(setCounting(false)).toBe('unavailable');
    expect(posthog.opt_out_capturing).not.toHaveBeenCalled();
  });
});

describe('what the About page promises', () => {
  it('never records screens', () => {
    expect(POSTHOG_OPTIONS.disable_session_recording).toBe(true);
  });

  it("keeps a visitor's distance from each trail out of recorded taps", () => {
    const row = readFileSync(path.resolve(__dirname, '../components/explore/TrailListItem.tsx'), 'utf8');
    expect(row).toMatch(/\{away && <span className="ph-no-capture /);
  });

  it('keeps words that come from a location out of recorded taps', () => {
    for (const bar of ['WalkBar', 'TrailDirections']) {
      const source = readFileSync(path.resolve(__dirname, `../components/explore/${bar}.tsx`), 'utf8');
      expect(source).toMatch(/return \(\s*<div className="ph-no-capture /);
    }
  });

  it("keeps whether the map is on someone out of recorded taps", () => {
    const source = readFileSync(path.resolve(__dirname, '../components/explore/ExploreView.tsx'), 'utf8');
    expect(source).toMatch(/aria-label="Keep the map on me"[^>]*className=\{`ph-no-capture /);
  });

  it('counts a walk by its trail and nothing else', () => {
    const source = readFileSync(path.resolve(__dirname, '../lib/useWalk.ts'), 'utf8');
    expect(source.match(/track\('[^']+', \{[^}]*\}\)/g)).toEqual([
      "track('trail_started', { trail })",
      "track('walk_still_open', { trail: current.trail })",
    ]);
  });
});
