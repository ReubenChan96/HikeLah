import { FEEDING_SOURCE, FEEDING_TIP, type NatureNote } from '@/lib/natureNotes';

interface Props {
  note: NatureNote | null;
}

/**
 * "What you might spot" on a trail page: a few animals and plants to look
 * out for, written for children and grandparents, with the guide pages the
 * lines come from. Nothing shows for a trail with no notes.
 */
export default function NatureNotes({ note }: Props) {
  if (!note || note.spots.length === 0) return null;
  const sources = [...note.sources, FEEDING_SOURCE];
  return (
    <section className="bg-white border border-gray-200 rounded-xl p-6" aria-labelledby="what-to-spot">
      <h2 id="what-to-spot" className="text-xl font-bold text-brand-dark border-b-2 border-brand-pale pb-2 mb-1">
        <i className="fas fa-binoculars mr-2" aria-hidden="true" />What you might spot
      </h2>
      <p className="text-sm text-gray-500 mb-4">Wild animals come and go, so it&apos;s a treat, not a promise.</p>
      <ul className="space-y-3">
        {note.spots.map(s => (
          <li key={s.name} className="rounded-xl bg-gray-50 p-4">
            <span className="font-semibold text-[#2D3748]">{s.name}</span>
            <p className="text-sm text-gray-600">{s.line}</p>
          </li>
        ))}
      </ul>
      <ul className="mt-4 space-y-1 text-sm text-[#2D3748]">
        {note.tip && (
          <li><i className="fas fa-lightbulb mr-2 text-brand-mid" aria-hidden="true" />{note.tip}</li>
        )}
        <li><i className="fas fa-hand-paper mr-2 text-brand-mid" aria-hidden="true" />{FEEDING_TIP}</li>
      </ul>
      <p className="mt-3 text-xs text-gray-500">
        In our own words, from{' '}
        {sources.map((src, i) => (
          <span key={src.url}>
            {i > 0 && (i === sources.length - 1 ? ' and ' : ', ')}
            <a href={src.url} target="_blank" rel="noopener noreferrer" className="underline">
              {src.label}<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </span>
        ))}
        .
      </p>
    </section>
  );
}
