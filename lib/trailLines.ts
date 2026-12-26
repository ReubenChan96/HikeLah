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

// Every colour and pattern HikeLah draws on a map lives in this file. One
// colour means one thing, and each thing also differs in shape or pattern, so
// the map still reads without colour vision (docs/map-colours.md).
// tests/mapColours.test.ts fails if a change breaks either rule.

/** Trails: their pins, their lines and, thicker with a white edge, the chosen one. */
export const TRAIL_LINE = { label: 'Trail', colour: '#A3195B' } as const;
/** The white edge around the chosen trail and every pin. */
export const EDGE_COLOUR = '#FFFFFF';
/** Where the user is. */
export const YOU_COLOUR = '#0B57D0';
/** Nearby attractions: white signposts with a dark ring and number (Tailwind `ink`). */
export const PLACE_COLOUR = '#1F2A14';

export type LinePattern = 'solid' | 'ticks' | 'dashes';

export interface PathStyle {
  types: string[];
  label: string;
  colour: string;
  pattern: LinePattern;
}

// The NParks tracks behind the trails, keyed by displayType(). Grouped by what
// a family needs to know, not by NParks' own track types.
export const TRAIL_LINE_STYLES: PathStyle[] = [
  {
    types: [
      'Footpath',
      'Boardwalk/Trail',
      'Pedestrian Overhead Bridge',
      'Bridge/Drain Crossing',
      'Underpass',
      'Service Track/Road',
    ],
    label: 'Walking path',
    colour: '#5E6B2E',
    pattern: 'solid',
  },
  { types: ['Cycle Track'], label: 'Cycling path, shared with walkers', colour: '#2B6CA3', pattern: 'solid' },
  { types: ['Staircase'], label: 'Steps', colour: '#5E6B2E', pattern: 'ticks' },
  { types: [BIKE_ONLY], label: 'Bike only (NParks)', colour: '#5F6368', pattern: 'dashes' },
];

const UNKNOWN_PATH: PathStyle = { types: [], label: 'Path', colour: '#5F6368', pattern: 'solid' };

function pathStyle(type: string | null | undefined): PathStyle {
  return TRAIL_LINE_STYLES.find(s => s.types.includes(type ?? '')) ?? UNKNOWN_PATH;
}

export function trailLineColour(type: string | null | undefined): string {
  return pathStyle(type).colour;
}

/** Google Maps line options for an NParks path, pattern included. */
export function pathLineOptions(type: string | null | undefined, weight: number): google.maps.Data.StyleOptions {
  const { colour, pattern } = pathStyle(type);
  if (pattern === 'dashes') {
    return {
      strokeOpacity: 0,
      icons: [{
        icon: { path: 'M 0,-1 0,1', strokeColor: colour, strokeOpacity: 1, strokeWeight: weight + 0.5, scale: 2.5 },
        offset: '0',
        repeat: '9px',
      }],
    };
  }
  const line = { strokeColor: colour, strokeOpacity: 1, strokeWeight: weight };
  if (pattern === 'solid') return line;
  return {
    ...line,
    icons: [{
      icon: { path: 'M -1,0 1,0', strokeColor: colour, strokeOpacity: 1, strokeWeight: weight, scale: 3 },
      offset: '0',
      repeat: '5px',
    }],
  };
}

/**
 * Links HikeLah suggests that aren't mapped paths (a hole in the map data, or
 * an MRT exit to a trail). Always drawn as dots in this colour, with this
 * label in the key, so nobody mistakes one for an official path.
 */
export const SUGGESTED_LINK = { label: 'Suggested walk (HikeLah)', colour: '#24380A' } as const;

// google.maps.SymbolPath.CIRCLE, written out because this file also loads where Google Maps doesn't.
const CIRCLE = 0 as google.maps.SymbolPath;

/** Google Maps polyline options for a dotted SUGGESTED_LINK line (pass a path and map with them). */
export function suggestedLinkStyle(): google.maps.PolylineOptions {
  return {
    strokeOpacity: 0,
    icons: [{
      icon: {
        path: CIRCLE,
        scale: 3,
        fillColor: SUGGESTED_LINK.colour,
        fillOpacity: 1,
        strokeColor: EDGE_COLOUR,
        strokeOpacity: 1,
        strokeWeight: 1,
      },
      offset: '0',
      repeat: '10px',
    }],
    zIndex: 13,
    clickable: false,
  };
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
