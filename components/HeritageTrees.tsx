import type { HeritageTree } from '@/lib/placesAlong';
import { TREE_METRES } from '@/lib/placesAlong';

interface Props {
  trees: (HeritageTree & { metres: number })[];
  /** "October 2025": when NParks last updated the dataset. */
  updated: string | null;
}

/**
 * "Heritage trees" on a trail page: trees NParks protects for their size,
 * age or story, within TREE_METRES of the trail's paths, nearest first, each
 * linking to its NParks page.
 */
export default function HeritageTrees({ trees, updated }: Props) {
  if (trees.length === 0) return null;
  return (
    <section className="bg-white border border-gray-200 rounded-xl p-6" aria-labelledby="heritage-trees">
      <h2 id="heritage-trees" className="text-xl font-bold text-brand-dark border-b-2 border-brand-pale pb-2 mb-1">
        <i className="fas fa-tree mr-2" aria-hidden="true" />Heritage trees
      </h2>
      <p className="text-sm text-gray-500 mb-4">
        Big, old or special trees that NParks looks after, within {TREE_METRES} m of the trail. See how many you can spot.
      </p>
      <ul className="space-y-3">
        {trees.map(t => (
          <li key={t.ht || `${t.name}-${t.lat}`} className="rounded-xl bg-gray-50 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="font-semibold text-[#2D3748]">{t.name}</span>
              {t.url && (
                <a href={t.url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-brand-dark underline underline-offset-4">
                  NParks page<span className="sr-only"> for the {t.name} (opens in a new tab)</span>
                </a>
              )}
            </div>
            {t.species && t.species !== t.name && <p className="text-sm italic text-gray-600">{t.species}</p>}
            {t.where && <p className="mt-1 text-sm text-gray-600">{t.where}</p>}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-gray-500">
        Contains information from NParks Heritage Trees{updated ? `, last updated ${updated},` : ''} from data.gov.sg
        under the terms of the{' '}
        <a href="https://data.gov.sg/open-data-licence" className="underline">Singapore Open Data Licence</a>.
      </p>
    </section>
  );
}
