/**
 * What the map and routes call a line NParks closes to walkers (walk: false
 * in the tracks file, from ALLOW_WALKING), whatever its track type. Mostly
 * mountain-bike trails; some may still be walkable, so they stay on the map.
 */
export const BIKE_ONLY = 'Bike only';

/** The type a tracks line is drawn and routed as: its NParks type, or BIKE_ONLY. */
export function displayType(properties: Record<string, unknown> | null | undefined): string {
  if (properties?.walk === false) return BIKE_ONLY;
  return typeof properties?.type === 'string' ? properties.type : '';
}

// Line colours for the NParks tracks layer, keyed by displayType().
export const TRAIL_LINE_STYLES = [
  { types: ['Footpath'],           label: 'Footpath',          colour: '#3D550C' },
  { types: ['Cycle Track'],        label: 'Cycle track',       colour: '#1F6FB2' },
  { types: ['Boardwalk/Trail'],    label: 'Boardwalk / trail', colour: '#8B4513' },
  { types: ['Staircase'],          label: 'Staircase',         colour: '#7B2D8E' },
  { types: ['Pedestrian Overhead Bridge', 'Bridge/Drain Crossing', 'Underpass'], label: 'Bridge / underpass', colour: '#B3261E' },
  { types: ['Service Track/Road'], label: 'Service road',      colour: '#555555' },
  { types: [BIKE_ONLY], label: 'Bike only (NParks)', colour: '#7D7F86' },
];

export function trailLineColour(type: string | null | undefined): string {
  return TRAIL_LINE_STYLES.find(s => s.types.includes(type ?? ''))?.colour ?? '#555555';
}

/**
 * Links HikeLah suggests that aren't mapped paths (an MRT exit to a trail, and
 * later a gap between park connectors). Always drawn dotted in this colour,
 * with this label in the legend, so nobody mistakes one for an official path.
 */
export const SUGGESTED_LINK = { label: 'Suggested walk (HikeLah)', colour: '#D9730D' } as const;

/** Google Maps polyline options for a dotted SUGGESTED_LINK line (pass a path and map with them). */
export function suggestedLinkStyle(): google.maps.PolylineOptions {
  return {
    strokeOpacity: 0,
    icons: [{
      icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, strokeColor: SUGGESTED_LINK.colour, strokeWeight: 4, scale: 2 },
      offset: '0',
      repeat: '10px',
    }],
    zIndex: 5,
    clickable: false,
  };
}
