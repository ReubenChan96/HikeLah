import type { Closure } from '@/lib/closures';
import { closureEndText } from '@/lib/closures';
import { linkSource } from '@/lib/usefulLinks';

interface Props {
  isActive: boolean;
  /** The trails table's own closure fields. */
  closureReason: string | null;
  closureUntil: Date | null;
  /** NParks closures that apply today (lib/closures.ts). */
  closures: Closure[];
}

function dbUntilText(until: Date | null): string | null {
  if (!until) return null;
  return new Date(until).toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' });
}

/**
 * The closure box on a trail page. Shows the whole trail closed when the
 * database says so, then each section NParks lists as closed or under works,
 * each with its detour, end date and a link to the publisher's notice.
 */
export default function TrailClosures({ isActive, closureReason, closureUntil, closures }: Props) {
  // The database's own reason shows when the trail is shut, or when NParks'
  // list has nothing for this trail (so a hand-entered note isn't lost).
  const showDbReason = Boolean(closureReason) && (!isActive || closures.length === 0);
  if (isActive && closures.length === 0 && !showDbReason) return null;

  const anyClosed = !isActive || showDbReason || closures.some(c => c.kind === 'closed');
  const tone = !isActive
    ? 'bg-red-50 border-red-300 text-red-800'
    : anyClosed
      ? 'bg-amber-50 border-amber-300 text-amber-900'
      : 'bg-sky-50 border-sky-300 text-sky-900';
  const heading = !isActive
    ? 'This trail is currently closed.'
    : anyClosed
      ? 'Part of this trail is closed. Check the detour before you go.'
      : 'There are works on this trail.';
  const dbUntil = dbUntilText(closureUntil);

  return (
    <div className="container mx-auto px-4 mb-4">
      <section className={`flex items-start gap-3 border rounded-xl p-4 ${tone}`} aria-labelledby="closures-heading">
        <i className="fas fa-exclamation-triangle mt-1 flex-shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <h2 id="closures-heading" className="font-bold">{heading}</h2>
          <ul className="mt-2 space-y-3">
            {showDbReason && (
              <li>
                {closureReason}.
                {dbUntil && <> Expected to reopen: <strong>{dbUntil}</strong>.</>}
              </li>
            )}
            {!showDbReason && !isActive && dbUntil && (
              <li>Expected to reopen: <strong>{dbUntil}</strong>.</li>
            )}
            {closures.map(c => {
              const end = closureEndText(c);
              return (
                <li key={`${c.what}-${c.from ?? ''}`}>
                  <p>{c.what}</p>
                  {c.detour && <p className="text-sm mt-0.5">{c.detour}</p>}
                  <p className="text-sm mt-0.5">
                    {end ? <>Expected to last until <strong>{end}</strong>. </> : <>No end date yet. </>}
                    <a href={c.source.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                      See the {linkSource(c.source.url).publisher} notice
                    </a>
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </div>
  );
}
