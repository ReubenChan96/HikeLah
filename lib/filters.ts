export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterGroup {
  label: string;
  options: FilterOption[];
}

// Option values match the classes buildCardClasses() puts on each card.
export const FILTER_GROUPS: FilterGroup[] = [
  {
    label: 'Difficulty',
    options: [
      { value: 'difficulty-easy', label: 'Easy' },
      { value: 'difficulty-moderate', label: 'Moderate' },
      { value: 'difficulty-hard', label: 'Hard' },
    ],
  },
  {
    label: 'Region',
    options: [
      { value: 'region-north', label: 'North' },
      { value: 'region-south', label: 'South' },
      { value: 'region-east', label: 'East' },
      { value: 'region-west', label: 'West' },
      { value: 'region-central', label: 'Central' },
    ],
  },
  {
    label: 'Type',
    options: [
      { value: 'type-challenge', label: 'Challenge Trail' },
      { value: 'type-park', label: 'Nature Park' },
      { value: 'type-connector', label: 'Park Connector' },
    ],
  },
  {
    label: 'Terrain',
    options: [
      { value: 'trail-walk', label: 'Paved' },
      { value: 'trail-forest', label: 'Off-road' },
    ],
  },
];

export function filterLabel(value: string, groups: FilterGroup[] = FILTER_GROUPS): string {
  for (const group of groups) {
    const option = group.options.find(o => o.value === value);
    if (option) return option.label;
  }
  return value;
}

// Faceted filtering: options inside one group widen the results (OR),
// different groups narrow them (AND). "North + Nature Park" means
// nature parks in the north, not everything in the north plus every park.
export function filterTrails<T extends { cardClasses: string }>(
  trails: T[],
  activeFilters: string[],
  groups: FilterGroup[] = FILTER_GROUPS,
): T[] {
  if (activeFilters.length === 0) return trails;

  const activeByGroup = groups
    .map(group => group.options.map(o => o.value).filter(v => activeFilters.includes(v)))
    .filter(values => values.length > 0);

  return trails.filter(trail => {
    const classes = new Set(trail.cardClasses.split(' '));
    return activeByGroup.every(values => values.some(v => classes.has(v)));
  });
}

/** Keeps only values that are real filter options, e.g. from a shared link. */
export function knownFilters(values: string[], groups: FilterGroup[] = FILTER_GROUPS): string[] {
  const known = new Set(groups.flatMap(g => g.options.map(o => o.value)));
  return [...new Set(values)].filter(v => known.has(v));
}
