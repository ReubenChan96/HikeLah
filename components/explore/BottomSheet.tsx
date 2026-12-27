'use client';

import { useRef, useState, type ReactNode, type PointerEvent } from 'react';
import { MAP_STRIP_PX, nearestSnap, shownHeight, type SheetSnap, type SheetStops } from '@/lib/sheet';

const FULL = `100% - ${MAP_STRIP_PX}px`;
/** A finger that moves less than this is a tap, not a drag. */
const TAP_PX = 6;

interface BottomSheetProps {
  snap: SheetSnap;
  onSnap: (snap: SheetSnap) => void;
  stops: SheetStops;
  /** Always-visible top part: the title row. Dragging it moves the sheet. Without one, the handle sits over the content. */
  header?: ReactNode;
  /** Sits under the header and stays put while the body scrolls (filters). */
  toolbar?: ReactNode;
  /** Stays at the bottom of the screen at every stop (directions). */
  footer?: ReactNode;
  /** Changes when the content does, so new content starts at the top. */
  contentKey: string;
  children: ReactNode;
  label: string;
}

/**
 * A sheet over the map on phones, with three stops (peek, half, full) that
 * you drag between or step through with the handle button. From the lg
 * breakpoint it becomes a plain side panel next to the map.
 */
export default function BottomSheet({
  snap,
  onSnap,
  stops,
  header,
  toolbar,
  footer,
  contentKey,
  children,
  label,
}: BottomSheetProps) {
  const sheetRef = useRef<HTMLElement>(null);
  const drag = useRef<{
    startY: number;
    startShown: number;
    sheetHeight: number;
    lastY: number;
    lastTime: number;
    velocity: number;
  } | null>(null);
  const [dragShown, setDragShown] = useState<number | null>(null);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    const area = sheetRef.current?.offsetParent;
    if (!area || event.button !== 0) return;
    // Let buttons and links in the header take their own taps.
    const control = (event.target as HTMLElement).closest('button, a');
    if (control && !control.hasAttribute('data-handle')) return;
    const sheetHeight = area.clientHeight - MAP_STRIP_PX;
    drag.current = {
      startY: event.clientY,
      startShown: shownHeight(snap, sheetHeight, stops),
      sheetHeight,
      lastY: event.clientY,
      lastTime: event.timeStamp,
      velocity: 0,
    };
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state) return;
    if (dragShown === null) {
      if (Math.abs(event.clientY - state.startY) < TAP_PX) return;
      // Only once it's a drag: capturing on the way down would swallow the handle's tap.
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const elapsed = event.timeStamp - state.lastTime;
    if (elapsed > 0) state.velocity = (event.clientY - state.lastY) / elapsed;
    state.lastY = event.clientY;
    state.lastTime = event.timeStamp;
    const shown = state.startShown - (event.clientY - state.startY);
    setDragShown(Math.max(stops.peek / 2, Math.min(state.sheetHeight, shown)));
  }

  function onPointerEnd(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    drag.current = null;
    setDragShown(null);
    if (!state) return;
    const moved = event.clientY - state.startY;
    if (Math.abs(moved) < TAP_PX) return;
    onSnap(nearestSnap(state.startShown - moved, state.sheetHeight, state.velocity, stops));
  }

  const next: SheetSnap = snap === 'peek' ? 'half' : snap === 'half' ? 'full' : 'peek';
  const height =
    dragShown !== null
      ? `${dragShown}px`
      : snap === 'peek'
        ? `min(${stops.peek}px, ${FULL})`
        : snap === 'half'
          ? `calc((${FULL}) * ${stops.half})`
          : `calc(${FULL})`;

  return (
    <section
      ref={sheetRef}
      aria-label={label}
      style={{ ['--sheet-height' as string]: height }}
      className={`absolute inset-x-0 bottom-0 z-10 flex h-[var(--sheet-height)] flex-col overflow-hidden rounded-t-3xl bg-brand-bg shadow-[0_-8px_24px_rgba(36,56,10,0.18)] ${
        dragShown === null ? 'transition-[height] duration-300 ease-out motion-reduce:transition-none' : ''
      } lg:static lg:h-full lg:rounded-none lg:border-r lg:border-brand-dark/10 lg:shadow-none`}
    >
      <div
        className={
          header
            ? 'flex-none touch-none select-none lg:touch-auto'
            : 'absolute left-1/2 top-0 z-10 w-20 -translate-x-1/2 touch-none select-none lg:hidden'
        }
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        <button
          type="button"
          data-handle
          onClick={() => onSnap(next)}
          aria-label={snap === 'full' ? 'Show more of the map' : 'Show more of the panel'}
          className={`mx-auto flex w-full justify-center lg:hidden ${header ? 'h-6 items-center' : 'h-9 items-start pt-2.5'}`}
        >
          <span
            className={`h-1.5 w-12 rounded-full ${header ? 'bg-brand-dark/30' : 'bg-white shadow-[0_0_0_1px_rgba(36,56,10,0.5)]'}`}
            aria-hidden="true"
          />
        </button>
        {header}
      </div>
      {toolbar && <div className="flex-none">{toolbar}</div>}
      <div key={contentKey} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {/* Behind the content's own top (z-[2]), so it only shows once that scrolls away, and text never runs under the handle. */}
        {!header && <div className="sticky top-0 z-[1] -mb-6 h-6 bg-brand-bg lg:hidden" aria-hidden="true" />}
        {children}
      </div>
      {footer && <div className="flex-none">{footer}</div>}
    </section>
  );
}
