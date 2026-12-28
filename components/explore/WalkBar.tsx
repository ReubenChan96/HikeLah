import { useEffect, useRef } from 'react';
import DirectionsLink from '@/components/DirectionsLink';
import { POSITION_NEWS, positionWords, type PositionState } from '@/lib/walk';
import type { ExploreTrail } from '@/lib/explore';
import { startUrl } from '@/lib/trailStarts';
import { barButton } from './TrailDirections';

interface WalkBarProps {
  trail: ExploreTrail;
  position: PositionState;
  onEnd: () => void;
}

/** The slim dark bar while a walk is on: how sure the pin is, and the way out. */
export default function WalkBar({ trail, position, onEnd }: WalkBarProps) {
  // Start is gone once a walk is on, so the keyboard moves to its replacement.
  const endRef = useRef<HTMLButtonElement>(null);
  useEffect(() => endRef.current?.focus({ preventScroll: true }), []);
  // ph-no-capture: these words come from someone's location.
  return (
    <div className="ph-no-capture flex min-h-[76px] items-center justify-between gap-3 bg-brand-deep px-4 pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5 text-brand-bg lg:px-6">
      <div className="min-w-0">
        <p className="truncate text-[15px] font-semibold leading-5">{trail.name}</p>
        <p className="line-clamp-2 text-sm leading-[18px] text-[#DDE3C8]">{positionWords(position)}</p>
        <p className="sr-only" aria-live="polite">{POSITION_NEWS[position.kind]}</p>
      </div>
      <div className="flex flex-none gap-2">
        {position.kind === 'far' && trail.start && (
          <DirectionsLink trail={trail.name} to="start" href={startUrl(trail.start)} className={barButton.main}>
            Directions
            <span className="sr-only"> (opens Google Maps in a new tab)</span>
          </DirectionsLink>
        )}
        <button ref={endRef} type="button" onClick={onEnd} className={barButton.quiet}>
          End<span className="sr-only"> this walk</span>
        </button>
      </div>
    </div>
  );
}
