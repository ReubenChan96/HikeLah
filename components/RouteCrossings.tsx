import { crossingHeading, type RouteDefinition } from '@/lib/routes';

const FACTS = [
  { key: 'shelter', icon: 'fa-umbrella', label: 'Shelter' },
  { key: 'steps', icon: 'fa-wheelchair', label: 'Steps' },
  { key: 'roads', icon: 'fa-traffic-light', label: 'Roads' },
] as const;

/** "Between the pathways" on a trail page: the paths and streets that join one pathway to the next. */
export default function RouteCrossings({ crossings }: { crossings: NonNullable<RouteDefinition['crossings']> }) {
  if (crossings.length === 0) return null;
  return (
    <section className="bg-white border border-gray-200 rounded-xl p-6" aria-labelledby="crossings-heading">
      <h2 id="crossings-heading" className="text-xl font-bold text-brand-dark border-b-2 border-brand-pale pb-2 mb-4">
        Between the pathways
      </h2>
      <ul className="space-y-4">
        {crossings.map(c => (
          <li key={`${c.from}-${c.to}`}>
            <h3 className="font-semibold text-[#2D3748]">{crossingHeading(c)}</h3>
            <p className="mt-1 text-[#2D3748]">{c.note}</p>
            <ul className="mt-2 space-y-1 text-sm text-[#2D3748]">
              {FACTS.map(f => (
                <li key={f.key} className="flex gap-2">
                  <i className={`fas ${f.icon} w-4 mt-1 text-brand-light`} aria-hidden="true" />
                  <span>
                    <span className="sr-only">{f.label}: </span>
                    {c[f.key]}
                  </span>
                </li>
              ))}
            </ul>
            <ol className="mt-2 flex flex-wrap items-center gap-x-1 text-sm text-gray-600" aria-label="Follow">
              {c.via.map((name, i) => (
                <li key={`${i}-${name}`} className="flex items-center gap-1">
                  {i > 0 && <i className="fas fa-angle-right text-xs text-brand-light" aria-hidden="true" />}
                  {name}
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-gray-500">
        Way names from{' '}
        <a href="https://www.openstreetmap.org/copyright" className="underline underline-offset-2">
          © OpenStreetMap contributors
        </a>
        .
      </p>
    </section>
  );
}
