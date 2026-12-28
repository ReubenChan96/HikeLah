import { useEffect, useRef } from 'react';
import DirectionsLink from '@/components/DirectionsLink';
import type { RouteSummary } from '@/lib/buildRoutes';
import StationTag from '@/components/StationTag';
import type { ExploreTrail } from '@/lib/explore';
import { fromStation, startUrl } from '@/lib/trailStarts';
import { formatKm } from '@/lib/trailWalk';

interface TrailDirectionsProps {
  trail: ExploreTrail;
  route: RouteSummary | null;
  /** The person is standing at the trail's start. */
  arrived: boolean;
  /** Put the keyboard on Start, after a walk ends. */
  focusStart: boolean;
  onStart: () => void;
}

/** How far is left once you're at the start: "5.6 km to Kent Ridge Park". */
function walkAhead(route: RouteSummary | null): string {
  if (!route) return 'Follow the trail signs on the ground';
  const last = route.stops[route.stops.length - 1]?.name;
  if (route.shape === 'one-way' && last) return `${formatKm(route.km)} to ${last}`;
  return `${formatKm(route.km)} ${route.shape === 'loop' ? 'loop' : 'there and back'}`;
}

const button =
  'flex min-h-11 flex-none items-center justify-center rounded-full px-4 text-base font-semibold focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-sun';
/** The buttons on the dark bar: one that stands out, and the quieter one beside it. */
export const barButton = {
  main: `${button} bg-sun text-brand-deep hover:bg-sun-light`,
  quiet: `${button} text-brand-bg ring-2 ring-inset ring-brand-bg/60 hover:bg-brand-dark`,
};

/** The slim dark bar at the bottom of the trail panel, one row so the trail keeps the screen: get to the start, or start walking. */
export default function TrailDirections({ trail, route, arrived, focusStart, onStart }: TrailDirectionsProps) {
  const { start } = trail;
  const startRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (focusStart) startRef.current?.focus({ preventScroll: true });
  }, [focusStart]);
  const title = arrived
    ? "You're at the start"
    : start
      ? `Start at ${start.name}`
      : "We don't have a start point for this trail yet";

  // ph-no-capture: the bar changes at the start, so counting its text would say where someone is.
  return (
    <div className="ph-no-capture flex items-center justify-between gap-3 bg-brand-deep px-4 pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5 text-brand-bg lg:px-6">
      <div className="min-w-0" aria-live="polite">
        <p className="line-clamp-4 text-[15px] font-semibold leading-5">{title}</p>
        {arrived && <p className="line-clamp-2 text-sm leading-[18px] text-[#DDE3C8]">{walkAhead(route)}</p>}
        {!arrived && start && (
          <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm leading-[18px] text-[#DDE3C8]">
            <StationTag station={start.station} />
            <span className="line-clamp-2">{fromStation(start)}</span>
          </p>
        )}
      </div>
      <div className="flex flex-none gap-2">
        {!arrived && start && (
          <DirectionsLink trail={trail.name} to="start" href={startUrl(start)} className={barButton.main}>
            Directions
            <span className="sr-only"> (opens Google Maps in a new tab)</span>
          </DirectionsLink>
        )}
        {!trail.closed && (
          <button ref={startRef} type="button" onClick={onStart} className={arrived ? barButton.main : barButton.quiet}>
            Start<span className="sr-only"> walking on this map</span>
          </button>
        )}
      </div>
    </div>
  );
}
