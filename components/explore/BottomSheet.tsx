'use client';

import { useRef, useState, type ReactNode, type PointerEvent } from 'react';
import { HALF_SHOWN, PEEK_PX, nearestSnap, shownHeight, type SheetSnap } from '@/lib/sheet';

export type { SheetSnap };

const OFFSETS: Record<SheetSnap, string> = {
  peek: `calc(100% - ${PEEK_PX}px)`,
  half: `${Math.round((1 - HALF_SHOWN) * 100)}%`,
  full: '0px',
};

interface BottomSheetProps {
  snap: SheetSnap;
  onSnap: (snap: SheetSnap) => void;
  /** Always-visible top part: the title row. Dragging it moves the sheet. */
  header: ReactNode;
  /** Sits under the header and stays put while the body scrolls (filters). */
  toolbar?: ReactNode;
  children: ReactNode;
  label: string;
}

/**
 * A sheet over the map on phones, with three stops (peek, half, full) that
 * you drag between or step through with the handle button. From the lg
 * breakpoint it becomes a plain side panel next to the map.
 */
export default function BottomSheet({ snap, onSnap, header, toolbar, children, label }: BottomSheetProps) {
  const sheetRef = useRef<HTMLElement>(null);
  const drag = useRef<{ startY: number; startShown: number; lastY: number; lastTime: number; velocity: number } | null>(
    null,
  );
  const [dragShown, setDragShown] = useState<number | null>(null);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    const sheet = sheetRef.current;
    if (!sheet || event.button !== 0) return;
    // Let buttons and links in the header take their own taps.
    if ((event.target as HTMLElement).closest('button, a')) return;
    const startShown = shownHeight(snap, sheet.offsetHeight);
    drag.current = { startY: event.clientY, startShown, lastY: event.clientY, lastTime: event.timeStamp, velocity: 0 };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    const sheet = sheetRef.current;
    if (!state || !sheet) return;
    const elapsed = event.timeStamp - state.lastTime;
    if (elapsed > 0) state.velocity = (event.clientY - state.lastY) / elapsed;
    state.lastY = event.clientY;
    state.lastTime = event.timeStamp;
    const shown = state.startShown - (event.clientY - state.startY);
    setDragShown(Math.max(PEEK_PX / 2, Math.min(sheet.offsetHeight, shown)));
  }

  function onPointerEnd(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    const sheet = sheetRef.current;
    drag.current = null;
    setDragShown(null);
    if (!state || !sheet) return;
    const moved = event.clientY - state.startY;
    if (Math.abs(moved) < 6) return; // a tap, not a drag
    onSnap(nearestSnap(state.startShown - moved, sheet.offsetHeight, state.velocity));
  }

  const next: SheetSnap = snap === 'peek' ? 'half' : snap === 'half' ? 'full' : 'peek';
  const offset = dragShown !== null ? `calc(100% - ${dragShown}px)` : OFFSETS[snap];

  return (
    <section
      ref={sheetRef}
      aria-label={label}
      style={{ ['--sheet-offset' as string]: offset }}
      className={`absolute inset-x-0 bottom-0 z-10 flex h-[calc(100%-3.5rem)] flex-col rounded-t-3xl bg-brand-bg shadow-[0_-8px_24px_rgba(36,56,10,0.18)] translate-y-[var(--sheet-offset)] ${
        dragShown === null ? 'transition-transform duration-300 ease-out motion-reduce:transition-none' : ''
      } lg:static lg:h-full lg:translate-y-0 lg:rounded-none lg:shadow-none lg:border-r lg:border-brand-dark/10`}
    >
      <div
        className="flex-none touch-none select-none lg:touch-auto"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        <button
          type="button"
          onClick={() => onSnap(next)}
          aria-label={snap === 'full' ? 'Show more of the map' : 'Show more trails'}
          className="mx-auto flex h-6 w-full items-center justify-center lg:hidden"
        >
          <span className="h-1.5 w-12 rounded-full bg-brand-dark/30" aria-hidden="true" />
        </button>
        {header}
      </div>
      {toolbar && <div className="flex-none">{toolbar}</div>}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
    </section>
  );
}
