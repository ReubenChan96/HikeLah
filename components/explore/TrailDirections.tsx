import DirectionsLink from '@/components/DirectionsLink';
import LineIcon from '@/components/LineIcon';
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

/** The dark bar at the bottom of the trail panel: get to the start, or start walking once you're there. */
export default function TrailDirections({ trail, route, arrived }: TrailDirectionsProps) {
  const { navigation } = trail;
  if (!navigation) {
    return (
      <p className="bg-brand-deep px-6 py-5 text-base text-brand-bg">We don&apos;t have a start point for this trail yet.</p>
    );
  }
  const walk = arrived && navigation.route?.fromStart ? navigation.route : null;
  const title = walk ? "You're at the start" : `Start at ${navigation.startName ?? 'the pin on the map'}`;
  const detail = walk ? walkAhead(route) : trail.nearestMRT && `Nearest MRT: ${trail.nearestMRT.replace(/ MRT( station)?$/i, '')}`;

  // ph-no-capture: "Start walking" only shows at the start, so counting its text would say where someone is.
  return (
    <div className="ph-no-capture bg-brand-deep px-6 pb-[max(14px,env(safe-area-inset-bottom))] pt-4 text-[17px] leading-[25px] text-brand-bg">
      <div className="flex items-center gap-3.5" aria-live="polite">
        <LineIcon name="pin" size={28} strokeWidth={1.6} className="text-sun" />
        <div className="min-w-0">
          <p className="font-semibold">{title}</p>
          {detail && <p className="text-[15px] leading-[21px] text-[#DDE3C8]">{detail}</p>}
        </div>
      </div>
      <DirectionsLink
        trail={trail.name}
        to={walk ? 'route' : 'start'}
        href={walk ? walk.url : navigation.directionsUrl}
        className="mt-3.5 flex min-h-14 items-center justify-center rounded-full bg-sun text-lg font-semibold text-brand-deep hover:bg-sun-light focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-sun"
      >
        {walk ? 'Start walking' : 'Get directions'}
        <span className="sr-only"> (new tab)</span>
      </DirectionsLink>
      <p className="mt-2 text-center text-sm leading-5 text-[#DDE3C8]">Opens in Google Maps</p>
    </div>
  );
}
