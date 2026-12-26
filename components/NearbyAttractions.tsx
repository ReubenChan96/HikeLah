import { formatAttractionDistance, placeSearchUrl, type NearbyAttraction } from '@/lib/nearbyAttractions';
import { directionsUrl } from '@/lib/trailNavigation';

interface Props {
  attractions: NearbyAttraction[];
  /** True when distances are from the trail's lines, false when only from its pin. */
  fromLines: boolean;
  /** "June 2018": when STB last updated the dataset (opendata-sources.json). */
  updated: string | null;
}

/**
 * "Nearby attractions" on a trail page: places from STB's Tourist Attractions
 * dataset, nearest first, numbered to match the pins on the trail map. Each
 * one hands off to Google Maps for walking directions, and to a Maps search
 * for today's hours: STB's own hours and links date from 2018, so they aren't
 * shown.
 */
export default function NearbyAttractions({ attractions, fromLines, updated }: Props) {
  if (attractions.length === 0) return null;
  return (
    <section className="bg-white border border-gray-200 rounded-xl p-6" aria-labelledby="nearby-attractions">
      <h2 id="nearby-attractions" className="text-xl font-bold text-brand-dark border-b-2 border-brand-pale pb-2 mb-1">
        <i className="fas fa-map-signs mr-2" aria-hidden="true" />Nearby attractions
      </h2>
      <p className="text-sm text-gray-500 mb-4">
        Worth a detour before or after your walk. Distances are as the crow flies from the
        {fromLines ? ' nearest point of the trail' : ' trail start'}.
      </p>
      <ol className="space-y-3">
        {attractions.map((a, i) => (
          <li key={`${a.name}-${a.lat}-${a.lng}`} className="flex gap-3 rounded-xl bg-gray-50 p-4">
            <span
              aria-hidden="true"
              className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border-2 border-ink bg-white text-sm font-bold text-ink"
            >
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <h3 className="font-semibold text-[#2D3748]">{a.name}</h3>
                <span className="text-sm font-medium text-brand-mid">{formatAttractionDistance(a.km)}</span>
              </div>
              {a.summary && <p className="mt-1 text-sm text-gray-600">{a.summary}</p>}
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                <a
                  href={directionsUrl({ lat: a.lat, lng: a.lng }, 'walking')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-brand-dark underline underline-offset-4"
                >
                  Walking directions<span className="sr-only"> to {a.name} (opens Google Maps)</span>
                </a>
                <a
                  href={placeSearchUrl(a.name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-dark underline underline-offset-4"
                >
                  Hours and reviews<span className="sr-only"> for {a.name} (opens Google Maps)</span>
                </a>
              </div>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-[11px] leading-snug text-gray-500">
        Contains information from Tourist Attractions by the Singapore Tourism Board
        {updated ? `, last updated ${updated},` : ''} from data.gov.sg under the terms of the{' '}
        <a href="https://data.gov.sg/open-data-licence" className="underline">Singapore Open Data Licence</a>.
        We&apos;ve removed places that have since closed or moved, but check before you go.
      </p>
    </section>
  );
}
