// Stops for the explore page's bottom sheet, kept apart from the component
// so they can be tested without a browser.

export type SheetSnap = 'peek' | 'half' | 'full';

// How much of the sheet shows at each stop. The sheet itself is the map's
// height minus a strip at the top, so the map never disappears completely.
export const PEEK_PX = 152;
export const HALF_SHOWN = 0.55;

/** Pixels of the sheet showing at a stop, given the sheet's full height. */
export function shownHeight(snap: SheetSnap, sheetHeight: number): number {
  if (snap === 'peek') return Math.min(PEEK_PX, sheetHeight);
  if (snap === 'half') return Math.round(sheetHeight * HALF_SHOWN);
  return sheetHeight;
}

/** The stop nearest to `shown` pixels, nudged towards the way the finger moved. */
export function nearestSnap(shown: number, sheetHeight: number, velocity = 0): SheetSnap {
  // A quick flick (over 0.5 px/ms) goes one stop in its direction.
  const snaps: SheetSnap[] = ['peek', 'half', 'full'];
  const target = shown - velocity * 200;
  let best: SheetSnap = 'peek';
  let bestDistance = Infinity;
  for (const snap of snaps) {
    const d = Math.abs(shownHeight(snap, sheetHeight) - target);
    if (d < bestDistance) {
      bestDistance = d;
      best = snap;
    }
  }
  return best;
}

