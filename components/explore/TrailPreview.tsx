import Link from 'next/link';
import type { ExploreTrail } from '@/lib/explore';
import NavigateButtons from '@/components/NavigateButtons';
import TrackTrailOpened from '@/components/TrackTrailOpened';
import TrailPhoto from './TrailPhoto';
import { LEVELS } from '@/lib/levels';
import { LEVEL_STYLES } from '@/components/levelStyles';
import type { RouteSummary } from '@/lib/buildRoutes';
import { SHAPE_LABELS } from '@/lib/routes';

export default function TrailPreview({
  trail,
  away,
  route,
}: {
  trail: ExploreTrail;
  away: string | null;
  route: RouteSummary | null;
}) {
  const stats = [
    trail.distance && { icon: 'fa-route', text: trail.distance },
    trail.duration && { icon: 'fa-clock', text: trail.duration },
    trail.nearestMRT && { icon: 'fa-train', text: trail.nearestMRT },
    away && { icon: 'fa-location-arrow', text: away },
  ].filter((s): s is { icon: string; text: string } => Boolean(s));

  return (
    <article className="px-4 pb-6">
      <TrackTrailOpened trail={trail.name} />
      {/* No photo yet: skip the tile, so the buttons stay near the top of the sheet. */}
      {trail.image && (
        <TrailPhoto src={trail.image} sizes="(min-width: 1024px) 400px, 100vw" className="mb-3 h-40 w-full rounded-2xl" />
      )}

      <div className="flex flex-wrap items-center gap-2">
        {trail.level && (
          <span className={`rounded px-2 py-0.5 text-xs font-semibold ${LEVEL_STYLES[trail.level].badge}`}>
            {LEVELS[trail.level].label}
          </span>
        )}
        {trail.note && (
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
              trail.closed || /closed/i.test(trail.note) ? 'bg-red-100 text-red-800' : 'bg-brand-pale text-brand-dark'
            }`}
          >
            {trail.note}
          </span>
        )}
      </div>
      <h2 className="mt-1 text-2xl font-bold leading-tight text-ink">{trail.name}</h2>

      {stats.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-700">
          {stats.map(s => (
            <li key={s.icon} className="flex items-center gap-1.5">
              <i className={`fas ${s.icon} text-brand-light`} aria-hidden="true" />
              {s.text}
            </li>
          ))}
        </ul>
      )}

      {route && (
        <section className="mt-3 rounded-xl bg-brand-pale px-3 py-2.5" aria-label="Route">
          <p className="text-sm font-semibold text-brand-dark">
            {route.name} · {route.km} km {SHAPE_LABELS[route.shape]}
          </p>
          {route.stops.length > 1 && (
            <ol className="mt-1 flex flex-wrap items-center gap-x-1 text-xs text-ink/80">
              {route.stops.map((stop, i) => (
                <li key={stop.name} className="flex items-center gap-1">
                  {i > 0 && <i className="fas fa-angle-right text-[10px] text-brand-light" aria-hidden="true" />}
                  {stop.name}
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      {trail.walks && (
        <Link
          href={`${trail.href}#walks`}
          className="mt-3 inline-flex min-h-11 items-center gap-1 font-semibold text-brand-dark underline underline-offset-4"
        >
          {trail.walks} <i className="fas fa-arrow-right text-xs" aria-hidden="true" />
        </Link>
      )}

      <div className="mt-4">
        {trail.navigation ? (
          <NavigateButtons name={trail.name} navigation={trail.navigation} />
        ) : (
          <p className="text-sm text-gray-600">We don&apos;t have a start point for this trail yet.</p>
        )}
      </div>

      {trail.facilities.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Facilities and sightings">
          {trail.facilities.map(f => (
            <li key={f} className="rounded-full bg-white px-2.5 py-1 text-xs text-brand-dark ring-1 ring-brand-dark/15">
              {f}
            </li>
          ))}
        </ul>
      )}

      {trail.description && <p className="mt-4 line-clamp-4 text-sm leading-relaxed text-ink/85">{trail.description}</p>}

      <Link
        href={trail.href}
        className="mt-4 inline-flex items-center gap-1 font-semibold text-brand-dark underline-offset-4 hover:underline"
      >
        Trail details, weather and map <i className="fas fa-arrow-right text-xs" aria-hidden="true" />
      </Link>
    </article>
  );
}
