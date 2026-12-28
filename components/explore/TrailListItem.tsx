import type { ExploreTrail } from '@/lib/explore';
import StationTag from '@/components/StationTag';
import TrailPhoto from './TrailPhoto';
import { LEVELS } from '@/lib/levels';
import { LEVEL_STYLES } from '@/components/levelStyles';

export default function TrailListItem({
  trail,
  away,
  onSelect,
}: {
  trail: ExploreTrail;
  /** "2.4 km away", once we know where the user is. */
  away: string | null;
  onSelect: (id: number) => void;
}) {
  const facts = [trail.distance, trail.duration].filter(Boolean).join(' · ');
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(trail.id)}
        className="flex w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-dark"
      >
        <TrailPhoto src={trail.image} sizes="72px" className="h-[72px] w-[72px] flex-none rounded-xl" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-ink">{trail.name}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-gray-600">
            {trail.level && (
              <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${LEVEL_STYLES[trail.level].badge}`}>
                {LEVELS[trail.level].label}
              </span>
            )}
            {facts && <span>{facts}</span>}
            {/* ph-no-capture: PostHog records a tapped button's text. A few of these distances together would show where the visitor is. */}
            {away && <span className="ph-no-capture font-medium text-brand-dark">{away}</span>}
          </span>
          {trail.walks && <span className="mt-0.5 block truncate text-xs font-medium text-brand-dark">{trail.walks}</span>}
          {(trail.note || trail.start) && (
            <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-gray-600">
              {trail.start && <StationTag station={trail.start.station} className="!font-medium" />}
              {trail.note && <span className={trail.closed || /closed/i.test(trail.note) ? 'text-red-700' : ''}>{trail.note}</span>}
            </span>
          )}
        </span>
        <i className="fas fa-chevron-right flex-none text-xs text-gray-400" aria-hidden="true" />
      </button>
    </li>
  );
}
