import { LEVEL_STYLES } from '@/components/levelStyles';
import { formatDuration } from '@/lib/familyTrails';
import { LEVELS } from '@/lib/levels';
import { SHAPE_LABELS } from '@/lib/routes';
import { walkStops, type Walk } from '@/lib/walks';

/** "Pick your walk" on a trail page: every walk here with its own level, distance and time. */
export default function TrailWalks({ walks }: { walks: Walk[] }) {
  if (walks.length === 0) return null;
  return (
    <section id="walks" className="scroll-mt-24 bg-white border border-gray-200 rounded-xl p-6" aria-labelledby="walks-heading">
      <h2 id="walks-heading" className="text-xl font-bold text-brand-dark border-b-2 border-brand-pale pb-2 mb-4">
        Pick your walk
      </h2>
      <ul className="space-y-5">
        {walks.map(walk => (
          <li key={walk.name} className="border-b border-gray-100 pb-5 last:border-0 last:pb-0">
            <h3 className="font-semibold text-[#2D3748]">{walk.name}</h3>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-gray-600">
              <span className={`rounded px-2 py-0.5 text-xs font-semibold ${LEVEL_STYLES[walk.level].badge}`}>
                {LEVELS[walk.level].label}
              </span>
              <span>
                {walk.km} km {SHAPE_LABELS[walk.shape]} · about {formatDuration(walk.hours)}
              </span>
            </p>
            <p className="mt-2 text-[#2D3748]">{walk.about}</p>
            <ol className="mt-2 flex flex-wrap items-center gap-x-1 text-sm text-gray-600" aria-label="The way">
              {walkStops(walk).map((stop, i) => (
                <li key={stop} className="flex items-center gap-1">
                  {i > 0 && <i className="fas fa-angle-right text-xs text-brand-light" aria-hidden="true" />}
                  {stop}
                </li>
              ))}
            </ol>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-600">
              {walk.tips.map(tip => <li key={tip}>{tip}</li>)}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}
