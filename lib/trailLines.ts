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

/**
 * Trails: a dark green ribbon with yellow stitching, and pins in the same two
 * colours. The stitching is what sets a trail apart from the green walking
 * paths, with or without colour vision, so never draw one as a plain line.
 */
export const TRAIL_LINE = { label: 'Trail', colour: '#3D550C', stitch: '#F6B93B' } as const;
/** The white edge around the chosen trail and every pin. */
export const EDGE_COLOUR = '#FFFFFF';
/**
 * Where the user is: a yellow disc with a walker on it. The Start stop is
 * yellow too, so the walker is what tells them apart: never draw one without it.
 */
export const YOU = { label: 'You', colour: TRAIL_LINE.stitch, ring: '#24380A' } as const;
/** Nearby attractions: white signposts with a dark ring and number (Tailwind `ink`). */
export const PLACE_COLOUR = '#1F2A14';

/**
 * Other paths around an open trail: a thin green line in a soft green band, so
 * they stay in the background without turning into hairlines.
 */
export const NEARBY_PATH = { label: 'Nearby path', colour: '#64823A', band: '#CFE0AE', bandWeight: 10 } as const;

/** No line on a map is thinner than this, in pixels, at any zoom, unless a band surrounds it. */
export const MIN_LINE_WEIGHT = 3;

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
  { types: [BIKE_ONLY], label: 'Bikes only', colour: '#5F6368', pattern: 'dashes' },
];

const UNKNOWN_PATH: PathStyle = { types: [], label: 'Path', colour: '#5F6368', pattern: 'solid' };

function pathStyle(type: string | null | undefined): PathStyle {
  return TRAIL_LINE_STYLES.find(s => s.types.includes(type ?? '')) ?? UNKNOWN_PATH;
}

export function trailLineColour(type: string | null | undefined): string {
  return pathStyle(type).colour;
}

/** Google Maps line options for an NParks path, pattern included. */
export function pathLineOptions(type: string | null | undefined): google.maps.Data.StyleOptions {
  const weight = MIN_LINE_WEIGHT;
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
      icon: { path: 'M -1,0 1,0', strokeColor: colour, strokeOpacity: 1, strokeWeight: 1, scale: 2.5 },
      offset: '0',
      repeat: '6px',
    }],
  };
}

/**
 * Links HikeLah suggests that aren't mapped paths (a hole in the map data, or
 * an MRT exit to a trail). Always drawn as dots in this colour, with this
 * label in the key, so nobody mistakes one for an official path.
 */
export const SUGGESTED_LINK = { label: 'Suggested walk by Hikelah', colour: '#24380A' } as const;

// google.maps.SymbolPath.CIRCLE, written out because this file also loads where Google Maps doesn't.
const CIRCLE = 0 as google.maps.SymbolPath;

/** Google Maps line options for a trail: the ribbon and its stitches, sized to the ribbon. */
export function trailLineOptions(weight: number): google.maps.Data.StyleOptions {
  return {
    strokeColor: TRAIL_LINE.colour,
    strokeOpacity: 1,
    strokeWeight: weight,
    icons: [{
      icon: { path: CIRCLE, scale: weight * 0.2, fillColor: TRAIL_LINE.stitch, fillOpacity: 1, strokeOpacity: 0 },
      offset: '0',
      repeat: `${Math.round(weight) + 2}px`,
    }],
  };
}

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
