// Line colours for the NParks tracks layer, keyed by the GeoJSON `type` property.
export const TRAIL_LINE_STYLES = [
  { types: ['Footpath'],           label: 'Footpath',          colour: '#3D550C' },
  { types: ['Cycle Track'],        label: 'Cycle track',       colour: '#1F6FB2' },
  { types: ['Boardwalk/Trail'],    label: 'Boardwalk / trail', colour: '#8B4513' },
  { types: ['Staircase'],          label: 'Staircase',         colour: '#7B2D8E' },
  { types: ['Pedestrian Overhead Bridge', 'Bridge/Drain Crossing', 'Underpass'], label: 'Bridge / underpass', colour: '#B3261E' },
  { types: ['Service Track/Road'], label: 'Service road',      colour: '#555555' },
];

export function trailLineColour(type: string | null | undefined): string {
  return TRAIL_LINE_STYLES.find(s => s.types.includes(type ?? ''))?.colour ?? '#555555';
}
