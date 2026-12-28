// Stops for the explore page's bottom sheet, kept apart from the component
// so they can be tested without a browser.

export type SheetSnap = 'peek' | 'half' | 'full';

export interface SheetStops {
  /** Pixels showing at the lowest stop. */
  peek: number;
  /** Share of the sheet showing at the middle stop, 0 to 1. */
  half: number;
}

/** Browsing the list: the title and filters show, and the map keeps most of the screen. */
export const LIST_STOPS: SheetStops = { peek: 152, half: 0.55 };
/** One trail open: its name and directions stay in reach, or its details with the trail drawn above them. */
export const TRAIL_STOPS: SheetStops = { peek: 296, half: 0.65 };

/** Walking: only the bar shows, so the map has the screen. The details are a drag away. */
export const WALK_STOPS: SheetStops = { peek: 100, half: 0.65 };

/** Map left showing above a full sheet, so it never disappears completely. */
export const MAP_STRIP_PX = 56;

/** Pixels of the sheet showing at a stop, given the sheet's full height. */
export function shownHeight(snap: SheetSnap, sheetHeight: number, stops: SheetStops = LIST_STOPS): number {
  if (snap === 'peek') return Math.min(stops.peek, sheetHeight);
  if (snap === 'half') return Math.round(sheetHeight * stops.half);
  return sheetHeight;
}

/** The stop nearest to `shown` pixels, nudged towards the way the finger moved. */
export function nearestSnap(shown: number, sheetHeight: number, velocity = 0, stops: SheetStops = LIST_STOPS): SheetSnap {
  // A quick flick (over 0.5 px/ms) goes one stop in its direction.
  const snaps: SheetSnap[] = ['peek', 'half', 'full'];
  const target = shown - velocity * 200;
  let best: SheetSnap = 'peek';
  let bestDistance = Infinity;
  for (const snap of snaps) {
    const d = Math.abs(shownHeight(snap, sheetHeight, stops) - target);
    if (d < bestDistance) {
      bestDistance = d;
      best = snap;
    }
  }
  return best;
}
