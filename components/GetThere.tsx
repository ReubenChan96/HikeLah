'use client';

import Link from 'next/link';
import { fromStation, startUrl, type TrailStart } from '@/lib/trailStarts';
import { useShare } from '@/lib/useShare';
import DirectionsLink from './DirectionsLink';
import StartWalkLink from './StartWalkLink';
import StationTag from './StationTag';

interface Props {
  trail: string;
  trailId: number;
  start: TrailStart | null;
  parking: string | null;
  /** The whole trail is closed, so there's no walk to start. */
  closed: boolean;
}

const button =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark';

/**
 * The only directions on a trail page: one place to start, the station and
 * exit for it, and one button there. Other places to start wait behind a tap.
 */
export default function GetThere({ trail, trailId, start, parking, closed }: Props) {
  const { share, copied } = useShare(trail);
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6" aria-labelledby="get-there">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="get-there" className="text-xl font-bold text-brand-dark">Get there</h2>
        <Link href={`/explore?trail=${trailId}`} className="text-sm font-semibold text-brand-dark underline underline-offset-4">
          See it on the trail map
        </Link>
      </div>
      {start ? (
        <>
          <p className="mt-3 text-lg font-semibold leading-snug text-ink">Start at {start.name}</p>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-ink">
            <StationTag station={start.station} />
            <span className="text-gray-700">{fromStation(start)}</span>
          </p>
          {start.note && <p className="mt-1 text-sm text-gray-700">{start.note}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <DirectionsLink trail={trail} to="start" href={startUrl(start)} className={`${button} bg-brand-dark text-white hover:bg-brand-mid`}>
              <i className="fas fa-directions" aria-hidden="true" />
              Directions{' '}
              <span className="sr-only">to the start in Google Maps (opens in a new tab)</span>
            </DirectionsLink>
            {!closed && (
              <StartWalkLink trail={trail} trailId={trailId} className={`${button} bg-sun text-brand-deep hover:bg-sun-light`}>
                <i className="fas fa-hiking" aria-hidden="true" />
                Start{' '}
                <span className="sr-only">walking {trail} on our map</span>
              </StartWalkLink>
            )}
            <button
              type="button"
              onClick={() => share(`${trail}: directions`, startUrl(start))}
              className={`${button} border-2 border-brand-dark/20 text-brand-dark hover:bg-brand-pale`}
            >
              <i className={`fas ${copied ? 'fa-check' : 'fa-share-square'}`} aria-hidden="true" />
              {copied ? 'Link copied' : 'Send'}
            </button>
          </div>
          {start.others && (
            <details className="group mt-4">
              <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-semibold text-brand-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-dark [&::-webkit-details-marker]:hidden">
                <span className="underline underline-offset-4">Start somewhere else</span>
                <i className="fas fa-chevron-down text-xs group-open:rotate-180" aria-hidden="true" />
              </summary>
              <ul className="space-y-3">
                {start.others.map(place => (
                  <li key={place.name} className="flex items-center justify-between gap-4">
                    <span className="min-w-0 text-sm text-ink">
                      <span className="block font-semibold first-letter:uppercase">{place.name}</span>
                      <span className="flex flex-wrap items-center gap-x-2">
                        <StationTag station={place.station} />
                        <span className="text-gray-700">{fromStation(place)}</span>
                      </span>
                    </span>
                    <DirectionsLink
                      trail={trail}
                      to="other_start"
                      href={startUrl(place)}
                      className="inline-flex min-h-11 flex-none items-center text-sm font-semibold text-brand-dark underline underline-offset-4"
                    >
                      Directions<span className="sr-only"> to {place.name} in Google Maps (opens in a new tab)</span>
                    </DirectionsLink>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      ) : (
        <p className="mt-3 text-sm text-gray-600">We don&apos;t have a start point for this trail yet.</p>
      )}
      {parking && (
        <p className="mt-4 text-sm text-ink">
          <i className="fas fa-parking mr-2 text-brand-light" aria-hidden="true" />
          Carpark: {parking}
        </p>
      )}
    </section>
  );
}
