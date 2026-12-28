import Link from 'next/link';
import DirectionsLink from '@/components/DirectionsLink';
import NoLineNote from '@/components/NoLineNote';
import LineIcon, { type IconName } from '@/components/LineIcon';
import TrackTrailOpened from '@/components/TrackTrailOpened';
import type { RouteSummary } from '@/lib/buildRoutes';
import { panelLengths, type ExploreTrail } from '@/lib/explore';
import { LEVELS } from '@/lib/levels';
import { walkStops, walkSummary, type WalkStop } from '@/lib/trailWalk';
import { useShare } from '@/lib/useShare';
import TrailPhoto from './TrailPhoto';

const FACILITY_ICON: Record<string, IconName> = {
  Toilets: 'toilet',
  Shelters: 'shelter',
  'Wheelchair accessible': 'wheelchair',
  'Dog-friendly': 'paw',
  'Flora & fauna': 'leaf',
  Wildlife: 'bird',
};

const heading = 'font-display text-2xl font-semibold leading-8 text-brand-deep';
const onPhoto =
  'inline-flex h-11 items-center rounded-full bg-brand-deep text-brand-bg hover:bg-brand-dark focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-sun';

interface TrailPreviewProps {
  trail: ExploreTrail;
  away: string | null;
  route: RouteSummary | null;
  /** We have no line for this trail, so the map shows only its pin. */
  missingLine: boolean;
  /** Null during a walk, where only End leaves. */
  onBack: (() => void) | null;
}

/** One trail in the Explore panel: photo, figures, closures, the walk stop by stop and what's along it. */
export default function TrailPreview({ trail, away, route, missingLine, onBack }: TrailPreviewProps) {
  const { share, copied } = useShare(trail.name);
  const { fullTrail, walkKm } = panelLengths(trail, route);
  const stats = [
    { label: 'Full trail', value: fullTrail },
    { label: 'Time', value: trail.duration },
    { label: 'Level', value: trail.level && LEVELS[trail.level].label },
  ].filter(s => s.value);
  const googleRoute = trail.navigation?.route ?? null;

  return (
    <article className="text-[17px] leading-[25px] text-ink">
      <TrackTrailOpened trail={trail.name} />
      <header className={`relative z-[2] overflow-hidden bg-brand-deep text-brand-bg ${trail.image ? 'h-[190px] lg:h-[236px]' : 'pt-20'}`}>
        {trail.image && (
          <>
            <TrailPhoto src={trail.image} sizes="(min-width: 1024px) 420px, 100vw" className="!absolute inset-0" />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(36,56,10,.42)_0%,rgba(36,56,10,0)_34%,rgba(36,56,10,.9)_100%)]" />
          </>
        )}
        <div className="absolute inset-x-3.5 top-3.5 flex justify-between">
          {onBack && (
            <button type="button" onClick={onBack} className={`${onPhoto} gap-2 pl-3 pr-[18px] text-base font-semibold`}>
              <LineIcon name="back" size={20} strokeWidth={2} />
              All trails
            </button>
          )}
          <button
            type="button"
            onClick={() => share(trail.name, new URL(trail.href, window.location.origin).toString())}
            className={`${onPhoto} ml-auto ${copied ? 'gap-2 px-4 text-sm font-semibold' : 'w-11 justify-center'}`}
          >
            <LineIcon name={copied ? 'tick' : 'share'} size={21} />
            <span className={copied ? '' : 'sr-only'} aria-live="polite">
              {copied ? 'Link copied' : 'Share this trail'}
            </span>
          </button>
        </div>
        <h2
          className={`font-display px-6 pb-4 font-semibold tracking-[-0.01em] ${
            trail.image ? 'absolute inset-x-0 bottom-0' : ''
          } ${trail.name.length > 28 ? 'text-[28px] leading-8' : 'text-4xl leading-10'}`}
        >
          {trail.name}
        </h2>
      </header>

      <div className="px-6 pb-8 pt-[22px]">
        {stats.length > 0 && (
          <dl className="flex flex-wrap justify-between gap-x-4 gap-y-2">
            {stats.map(s => (
              <div key={s.label}>
                <dt className="text-sm text-[#56614A]">{s.label}</dt>
                <dd className={heading}>{s.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {away && <p className="mt-1 text-[15px] text-[#56614A] ph-no-capture">{away} from you</p>}

        <Closures trail={trail} />
        {missingLine && <NoLineNote className="mt-5 text-[15px] text-[#56614A]" />}

        {(route || googleRoute) && (
          <section aria-labelledby="walk-heading" className="mt-[30px]">
            <h3 id="walk-heading" className={heading}>The walk</h3>
            {route && (
              <>
                <p className="mt-1 font-semibold">{route.name}</p>
                <p>{walkSummary(route, walkKm)}</p>
                <ol className="mt-[18px]">
                  {walkStops(route, trail.closures, walkKm).map((stop, i, all) => (
                    <Stop key={`${i}-${stop.name}`} stop={stop} last={i === all.length - 1} />
                  ))}
                </ol>
              </>
            )}
            {googleRoute && (
              <>
                <DirectionsLink
                  trail={trail.name}
                  to="route"
                  href={googleRoute.url}
                  className="mt-3 inline-flex min-h-11 items-center font-semibold text-brand-dark underline underline-offset-[6px]"
                >
                  {googleRoute.label} in Google Maps
                  <span className="sr-only"> (opens in a new tab)</span>
                </DirectionsLink>
                <p className="text-sm text-[#56614A]">
                  Google picks the paths between the stops, so follow the trail signs on the ground.
                </p>
              </>
            )}
          </section>
        )}

        {trail.walks && (
          <Link
            href={`${trail.href}#walks`}
            className="mt-3 inline-flex min-h-11 items-center font-semibold text-brand-dark underline underline-offset-[6px]"
          >
            {trail.walks}
          </Link>
        )}

        {!route && trail.description && <p className="mt-6">{trail.description}</p>}

        {trail.facilities.length > 0 && (
          <section aria-labelledby="along-heading" className="mt-8">
            <h3 id="along-heading" className={heading}>Along the way</h3>
            <ul className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-3.5">
              {trail.facilities.map(f => (
                <li key={f} className="flex items-center gap-3">
                  <LineIcon name={FACILITY_ICON[f] ?? 'tick'} size={26} strokeWidth={1.5} className="text-brand-mid" />
                  {f}
                </li>
              ))}
            </ul>
          </section>
        )}

        <Link
          href={trail.href}
          className="mt-[22px] inline-flex min-h-11 items-center font-semibold text-brand-dark underline underline-offset-[6px]"
        >
          Weather, closures and full details
        </Link>
      </div>
    </article>
  );
}

function Closures({ trail }: { trail: ExploreTrail }) {
  const { closed, closures } = trail;
  if (!closed && closures.length === 0) return null;
  const title = closed
    ? 'This trail is closed'
    : closures.length === 1
      ? '1 section is closed'
      : `${closures.length} sections are closed`;
  return (
    <section
      aria-label="Closures"
      className="mt-5 flex gap-3 rounded-[14px] bg-[#FFEDD5] px-4 py-3.5 text-base leading-[23px] text-[#7C2D12]"
    >
      <LineIcon name="warning" className="text-[#9A3412]" />
      <div className="min-w-0">
        <strong className="font-semibold">{title}</strong>
        {closures.length > 0 && (
          <details>
            <summary className="-my-1 inline-block cursor-pointer list-none py-1 underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7C2D12] [&::-webkit-details-marker]:hidden">
              {closed ? 'See why' : 'See where before you go'}
            </summary>
            <ul className="mt-2 space-y-3 text-[15px] leading-[22px]">
              {closures.map(c => (
                <li key={c.what}>
                  {c.what} {c.detour}{' '}
                  {c.sourceUrl && (
                    <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                      See the notice<span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </section>
  );
}

function Stop({ stop, last }: { stop: WalkStop; last: boolean }) {
  return (
    <li className={`relative flex gap-3.5 ${last ? '' : 'pb-4'}`}>
      {!last && (
        <span className="absolute -bottom-1.5 left-[9px] top-5 border-l-[3px] border-dotted border-brand-mid" aria-hidden="true" />
      )}
      <span
        className={`relative mt-0.5 h-[21px] w-[21px] flex-none rounded-full border-brand-dark ${
          stop.end ? 'border-[5px] bg-sun' : 'border-4 bg-brand-bg'
        }`}
        aria-hidden="true"
      />
      <span className="min-w-0 flex-1">
        <span className={`block ${stop.end ? 'font-semibold' : ''}`}>{stop.name}</span>
        {stop.note && <span className="block text-sm text-[#56614A]">{stop.note}</span>}
        {stop.closed && <span className="block text-sm text-[#9A3412]">Closed section near here, see the notice above</span>}
      </span>
      {stop.distance && <span className="flex-none text-[15px] text-[#56614A]">{stop.distance}</span>}
    </li>
  );
}
