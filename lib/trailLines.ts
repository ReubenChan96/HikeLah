// Line colours for the NParks tracks layer, keyed by the GeoJSON `type` property.
export const TRAIL_LINE_STYLES = [
  { type: 'Footpath',           label: 'Footpath',          colour: '#3D550C' },
  { type: 'Cycle Track',        label: 'Cycle track',       colour: '#1F6FB2' },
  { type: 'Boardwalk/Trail',    label: 'Boardwalk / trail', colour: '#8B4513' },
  { type: 'Staircase',          label: 'Staircase',         colour: '#7B2D8E' },
  { type: 'Service Track/Road', label: 'Service road',      colour: '#555555' },
];

export function trailLineColour(type: string | null | undefined): string {
  return TRAIL_LINE_STYLES.find(s => s.type === type)?.colour ?? '#555555';
}
