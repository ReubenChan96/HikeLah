import { describe, expect, it } from 'vitest';
import { LIST_STOPS, TRAIL_STOPS, nearestSnap, shownHeight } from '@/lib/sheet';

describe('shownHeight', () => {
  it('shows a fixed strip, about half, or all of the sheet', () => {
    expect(shownHeight('peek', 700)).toBe(LIST_STOPS.peek);
    expect(shownHeight('half', 700)).toBe(385);
    expect(shownHeight('full', 700)).toBe(700);
  });

  it('opens a trail further than the list', () => {
    expect(shownHeight('half', 700, TRAIL_STOPS)).toBe(455);
    expect(shownHeight('peek', 700, TRAIL_STOPS)).toBe(TRAIL_STOPS.peek);
  });
});

describe('nearestSnap', () => {
  it('settles on the closest stop when the finger lifts slowly', () => {
    expect(nearestSnap(200, 700)).toBe('peek');
    expect(nearestSnap(400, 700)).toBe('half');
    expect(nearestSnap(650, 700)).toBe('full');
  });

  it('follows a quick flick to the next stop', () => {
    // Finger moving up at 1 px/ms from just above peek
    expect(nearestSnap(200, 700, -1)).toBe('half');
    // Finger moving down at 1 px/ms from just below full
    expect(nearestSnap(650, 700, 1)).toBe('half');
  });

  it("uses the open trail's own stops", () => {
    expect(nearestSnap(480, 700, 0, TRAIL_STOPS)).toBe('half');
    expect(nearestSnap(300, 700, 0, TRAIL_STOPS)).toBe('peek');
  });
});
