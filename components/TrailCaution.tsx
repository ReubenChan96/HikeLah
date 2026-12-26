import type { TrailCaution as Caution } from '@/types/trail';
import { linkSource } from '@/lib/usefulLinks';

/** Who this trail may not suit, with the page that says so (docs/levels.md). */
export default function TrailCaution({ caution }: { caution: Caution }) {
  const checked = new Date(`${caution.checked}-01T00:00:00Z`).toLocaleDateString('en-SG', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return (
    <p className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
      <strong>Before you bring little ones:</strong> {caution.text}{' '}
      <a href={caution.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
        See the {linkSource(caution.sourceUrl).publisher} page
      </a>{' '}
      (read {checked}).
    </p>
  );
}
