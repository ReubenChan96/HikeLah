import { formatMetres, type MrtAccess } from '@/lib/mrtAccess';
import { SUGGESTED_LINK } from '@/lib/trailLines';
import { walkingUrl } from '@/lib/trailNavigation';
import DirectionsLink from './DirectionsLink';

interface Props {
  trail: string;
  stations: MrtAccess[];
  /** "December 2026": when LTA last updated the exits dataset. */
  updated: string | null;
}

/**
 * "From the MRT" in a trail page's Get there box: the nearest stations, the
 * exit to use and about how long the walk is to where the exit meets the
 * trail's main walk and whether that's near the map pin or at the trail's
 * edge, each handing the walk to Google Maps. The trail map draws the same
 * links as dotted HikeLah lines.
 */
export default function FromTheMrt({ trail, stations, updated }: Props) {
  if (stations.length === 0) return null;
  return (
    <div className="mt-5 border-t border-gray-100 pt-4">
      <h3 className="font-semibold text-[#2D3748]">
        <i className="fas fa-subway mr-2 text-brand-mid" aria-hidden="true" />From the MRT
      </h3>
      <ul className="mt-2 space-y-2">
        {stations.map(s => (
          <li key={s.station} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-lg bg-gray-50 px-3 py-2">
            <span className="text-sm text-[#2D3748]">
              <span className="font-semibold">{s.station}</span>
              {s.exit ? `, ${s.exit}` : ''}
              <span className="text-gray-600">: about {s.minutes} min walk ({formatMetres(s.metres)} as the crow flies)</span>
              {s.fromPin && (
                <span className="block text-gray-600">
                  {s.fromPin.near
                    ? 'Joins the trail near the map pin.'
                    : `Joins the trail's edge, about ${formatMetres(s.fromPin.metres)} ${s.fromPin.direction} of the map pin.`}
                </span>
              )}
            </span>
            <DirectionsLink
              trail={trail}
              to="mrt"
              href={walkingUrl({ lat: s.lat, lng: s.lng }, s.join)}
              className="text-sm font-semibold text-brand-dark underline underline-offset-4"
            >
              Walk there<span className="sr-only"> from {s.station} {s.exit} (opens Google Maps)</span>
            </DirectionsLink>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-gray-500">
        On the map, the{' '}
        <span className="font-semibold" style={{ color: SUGGESTED_LINK.colour }}>dotted line</span> joins
        the exit to the nearest point of the trail&apos;s main walk, leaving out short paths that don&apos;t
        connect to it. It isn&apos;t a mapped path: follow Google Maps for the way.
        Contains information from LTA MRT Station Exit{updated ? `, last updated ${updated},` : ''} from data.gov.sg
        under the terms of the{' '}
        <a href="https://data.gov.sg/open-data-licence" className="underline">Singapore Open Data Licence</a>.
      </p>
    </div>
  );
}
