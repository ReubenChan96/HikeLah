import DirectionsLink from '@/components/DirectionsLink';
import type { RouteSummary } from '@/lib/buildRoutes';
import type { ExploreTrail } from '@/lib/explore';
import { formatKm } from '@/lib/trailWalk';

interface TrailDirectionsProps {
  trail: ExploreTrail;
  route: RouteSummary | null;
  /** The person is standing at the trail's start. */
  arrived: boolean;
}

/** How far is left once you're at the start: "5.6 km to Kent Ridge Park". */
function walkAhead(route: RouteSummary | null): string {
  if (!route) return 'Follow the trail signs on the ground';
  const last = route.stops[route.stops.length - 1]?.name;
  if (route.shape === 'one-way' && last) return `${formatKm(route.km)} to ${last}`;
  return `${formatKm(route.km)} ${route.shape === 'loop' ? 'loop' : 'there and back'}`;
}

/** The slim dark bar at the bottom of the trail panel, one row so the trail keeps the screen: get to the start, or start walking once you're there. */
export default function TrailDirections({ trail, route, arrived }: TrailDirectionsProps) {
  const { navigation } = trail;
  if (!navigation) {
    return (
      <p className="bg-brand-deep px-4 py-3 text-[15px] text-brand-bg lg:px-6">We don&apos;t have a start point for this trail yet.</p>
    );
  }
  const walk = arrived && navigation.route?.fromStart ? navigation.route : null;
  const title = walk ? "You're at the start" : `Start at ${navigation.startName ?? 'the pin on the map'}`;
  const detail = walk ? walkAhead(route) : trail.nearestMRT && `Nearest MRT: ${trail.nearestMRT.replace(/ MRT( station)?$/i, '')}`;

  // ph-no-capture: "Start walking" only shows at the start, so counting its text would say where someone is.
  return (
    <div className="ph-no-capture flex items-center justify-between gap-3 bg-brand-deep px-4 pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5 text-brand-bg lg:px-6">
      <div className="min-w-0" aria-live="polite">
        <p className="line-clamp-4 text-[15px] font-semibold leading-5">{title}</p>
        {detail && <p className="line-clamp-2 text-sm leading-[18px] text-[#DDE3C8]">{detail}</p>}
      </div>
      <DirectionsLink
        trail={trail.name}
        to={walk ? 'route' : 'start'}
        href={walk ? walk.url : navigation.directionsUrl}
        className="flex min-h-11 flex-none items-center justify-center rounded-full bg-sun px-4 text-base font-semibold text-brand-deep hover:bg-sun-light focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-sun"
      >
        {walk ? 'Start walking' : 'Get directions'}
        <span className="sr-only"> (opens Google Maps in a new tab)</span>
      </DirectionsLink>
    </div>
  );
}
