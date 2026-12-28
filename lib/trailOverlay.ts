import { EDGE_COLOUR, SUGGESTED_LINK, suggestedLinkStyle, TRAIL_LINE, trailLineOptions, YOU } from '@/lib/trailLines';
import { shapeBounds, type TrailShape } from '@/lib/trailShape';
import type { Bounds, LatLng, Position } from '@/lib/geo';

// How the chosen trail looks, on the Explore map and on a trail's own page: a
// green ribbon with yellow stitches and a white edge, a ringed stop and name tag
// where you start and finish, and dots over any hole in the map data. Drawn
// above everything else on the map.

const LAYER = { edge: 10, line: 11, gap: 12 };

// A teardrop 28 px tall with its tip on the trail, and Font Awesome's hiker in its head.
export const PIN_PATH = 'M0 0C-2-6-10-10-10-18A10 10 0 1 1 10-18C10-10 2-6 0 0Z';
const PIN_HEAD = -18;
const HIKER = '\uf6ec';
const WALKER = '\uf554';
const ICON_FONT = { fontFamily: '"Font Awesome 5 Free"', fontWeight: '900' };

/** How a trail's pin looks: green with a yellow hiker, so it reads as a walk and not just a dot. */
export function trailPin(
  maps: typeof google.maps,
  chosen = false,
): { icon: google.maps.Symbol; label: google.maps.MarkerLabel } {
  const scale = chosen ? 1.5 : 1.1;
  return {
    icon: {
      path: PIN_PATH,
      scale,
      fillColor: TRAIL_LINE.colour,
      fillOpacity: 1,
      strokeColor: EDGE_COLOUR,
      strokeWeight: 2,
      labelOrigin: new maps.Point(0, PIN_HEAD),
    },
    label: {
      ...ICON_FONT,
      text: HIKER,
      color: TRAIL_LINE.stitch,
      fontSize: `${Math.round(12 * scale)}px`,
    },
  };
}

/** Where the user is. Centred on the spot, not a teardrop, so it doesn't hide the path ahead. */
export function youPin(maps: typeof google.maps): { icon: google.maps.Symbol; label: google.maps.MarkerLabel } {
  return {
    icon: {
      path: maps.SymbolPath.CIRCLE,
      scale: 13,
      fillColor: YOU.colour,
      fillOpacity: 1,
      strokeColor: YOU.ring,
      strokeWeight: 3,
    },
    label: { ...ICON_FONT, text: WALKER, color: YOU.ring, fontSize: '15px' },
  };
}

type TagLook = 'start' | 'finish' | 'mrt';

const TAG_TEXT: Record<TagLook, string> = {
  start: EDGE_COLOUR,
  finish: SUGGESTED_LINK.colour,
  mrt: SUGGESTED_LINK.colour,
};

// Clear of the point's own marker, or on the point when nothing else marks it.
const TAG_OFFSET = { above: -28, on: 0, below: 28 };
export type TagSide = keyof typeof TAG_OFFSET;

/** The side facing away from the trail, so the tag doesn't cover the line. */
export function outwardSide(lat: number, bounds: Bounds | null): TagSide {
  return bounds && lat < (bounds.south + bounds.north) / 2 ? 'below' : 'above';
}

/** "Bedok Reservoir MRT Station, Exit B" is "Bedok Reservoir" on the map: the tag has a train on it, and the page lists the exits. */
export const shortStation = (name: string) => name.replace(/ (MRT|LRT)( Station)?/g, '').replace(/, Exit .*$/, '');

/** A name tag beside a point on the map. Styled in app/globals.css (.map-tag). */
export function mapTag(
  maps: typeof google.maps,
  map: google.maps.Map,
  position: LatLng,
  text: string,
  look: TagLook,
  side: TagSide,
): google.maps.Marker {
  return new maps.Marker({
    position,
    map,
    clickable: false,
    zIndex: look === 'mrt' ? 15 : 16,
    label: {
      text: look === 'mrt' ? shortStation(text) : text,
      className: `map-tag map-tag-${look}`,
      color: TAG_TEXT[look],
      fontSize: '14px',
      fontWeight: '600',
    },
    // Nothing to see but the label.
    icon: { path: 'M0 0', scale: 1, strokeOpacity: 0, fillOpacity: 0, labelOrigin: new maps.Point(0, TAG_OFFSET[side]) },
  });
}

/**
 * Draws the trail and returns a function that takes it off the map. With
 * `exits`, MRT exits are tagged around it, so a loop's one tag goes inside.
 */
export function drawTrail(maps: typeof google.maps, map: google.maps.Map, shape: TrailShape, exits = false): () => void {
  const drawn: (google.maps.Polyline | google.maps.Marker)[] = [];
  const add = (line: Position[], options: google.maps.PolylineOptions) =>
    drawn.push(new maps.Polyline({ clickable: false, ...options, path: line.map(([lng, lat]) => ({ lat, lng })), map }));
  const bounds = shapeBounds(shape);
  // A park's many small paths get a thinner ribbon than one linked route.
  const weight = shape.isRoute ? 8 : 6;
  const edge = { strokeColor: EDGE_COLOUR, strokeOpacity: 1, strokeWeight: weight + 5 };

  for (const line of shape.lines) {
    add(line, { ...edge, zIndex: LAYER.edge });
    add(line, { ...trailLineOptions(weight), zIndex: LAYER.line });
  }
  for (const gap of shape.gaps) {
    // The route line runs straight across the hole, so cover it before dotting it.
    add(gap, { ...edge, zIndex: LAYER.gap });
    add(gap, suggestedLinkStyle());
  }
  // Only where you start and where you finish or turn back: the panel lists the stops between.
  const oneTag = shape.stops.filter(stop => stop.tag).length === 1;
  for (const stop of shape.stops) {
    if (!stop.tag) continue;
    const position = { lat: stop.at[1], lng: stop.at[0] };
    const start = stop.tag === 'Start';
    const outward = outwardSide(position.lat, bounds);
    const inward = outward === 'above' ? 'below' : 'above';
    drawn.push(
      new maps.Marker({
        position,
        map,
        title: stop.name,
        zIndex: 6,
        icon: {
          path: maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: start ? TRAIL_LINE.stitch : EDGE_COLOUR,
          fillOpacity: 1,
          strokeColor: SUGGESTED_LINK.colour,
          strokeWeight: 5,
        },
      }),
      mapTag(maps, map, position, stop.tag, start ? 'start' : 'finish', exits && oneTag ? inward : outward),
    );
  }
  return () => drawn.forEach(item => item.setMap(null));
}
