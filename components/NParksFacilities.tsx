import { FACILITY_KINDS, FACILITY_METRES, type FacilityKind } from '@/lib/placesAlong';

interface Props {
  /** How many of each NParks maps along the trail, or null with no NParks lines to measure from. */
  counts: Record<FacilityKind, number> | null;
  /** "December 2026": when NParks last updated the dataset. */
  updated: string | null;
}

const LABELS: Record<FacilityKind, { one: string; many: string; icon: string }> = {
  toilet: { one: 'toilet', many: 'toilets', icon: 'fas fa-restroom' },
  water: { one: 'drinking fountain', many: 'drinking fountains', icon: 'fas fa-tint' },
  shelter: { one: 'shelter', many: 'shelters', icon: 'fas fa-umbrella' },
  playground: { one: 'playground', many: 'playgrounds', icon: 'fas fa-child' },
};

/**
 * Under the trail's facilities: what NParks' Park Facilities map shows near
 * the trail's paths. NParks' map misses some (it shows no toilets along
 * MacRitchie), so this lists only what it finds and never says "none".
 */
export default function NParksFacilities({ counts, updated }: Props) {
  if (!counts) return null;
  const found = FACILITY_KINDS.filter(k => counts[k] > 0);
  if (found.length === 0) return null;
  return (
    <div className="mt-4 border-t border-gray-100 pt-4">
      <p className="text-sm font-semibold text-[#2D3748]">On NParks&apos; map, within {FACILITY_METRES} m of the paths:</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {found.map(k => (
          <li key={k} className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-sm text-[#2D3748]">
            <i className={`${LABELS[k].icon} mr-1`} aria-hidden="true" />
            {counts[k]} {counts[k] === 1 ? LABELS[k].one : LABELS[k].many}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-gray-500">
        NParks&apos; map doesn&apos;t show every facility, so there may be more. Contains information from NParks Park
        Facilities{updated ? `, last updated ${updated},` : ''} from data.gov.sg under the terms of the{' '}
        <a href="https://data.gov.sg/open-data-licence" className="underline">Singapore Open Data Licence</a>.
      </p>
    </div>
  );
}
