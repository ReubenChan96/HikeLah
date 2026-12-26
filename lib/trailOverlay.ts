import { EDGE_COLOUR, SUGGESTED_LINK, suggestedLinkStyle, TRAIL_LINE, trailLineOptions } from '@/lib/trailLines';
import type { TrailShape } from '@/lib/trailShape';
import type { LatLng, Position } from '@/lib/geo';

// How the chosen trail looks, on the Explore map and on a trail's own page: a
// green ribbon with yellow stitches and a white edge, ringed stops, a name tag
// where you start and finish, and dots over any hole in the map data. Drawn
// above everything else on the map.

const LAYER = { edge: 10, line: 11, gap: 12 };

/** A trail's pin: yellow, ringed in the trail's green. */
export function trailPinIcon(maps: typeof google.maps, scale: number): google.maps.Symbol {
  return {
    path: maps.SymbolPath.CIRCLE,
    scale,
    fillColor: TRAIL_LINE.stitch,
    fillOpacity: 1,
    strokeColor: TRAIL_LINE.colour,
    strokeWeight: Math.max(3, scale * 0.55),
  };
}

type TagLook = 'start' | 'finish' | 'mrt';

const TAG_TEXT: Record<TagLook, string> = {
  start: EDGE_COLOUR,
  finish: SUGGESTED_LINK.colour,
  mrt: SUGGESTED_LINK.colour,
};

/** A name tag above a point on the map. Its box is styled in app/globals.css (.map-tag). */
export function mapTag(
  maps: typeof google.maps,
  map: google.maps.Map,
  position: LatLng,
  text: string,
  look: TagLook,
): google.maps.Marker {
  return new maps.Marker({
    position,
    map,
    clickable: false,
    zIndex: look === 'mrt' ? 15 : 16,
    label: { text, className: `map-tag map-tag-${look}`, color: TAG_TEXT[look], fontSize: '14px', fontWeight: '600' },
    // Nothing to see but the label, lifted clear of the point's own marker.
    icon: { path: 'M0 0', scale: 1, strokeOpacity: 0, fillOpacity: 0, labelOrigin: new maps.Point(0, -28) },
  });
}

/** Draws the trail and returns a function that takes it off the map. */
export function drawTrail(maps: typeof google.maps, map: google.maps.Map, shape: TrailShape): () => void {
  const drawn: (google.maps.Polyline | google.maps.Marker)[] = [];
  const add = (line: Position[], options: google.maps.PolylineOptions) =>
    drawn.push(new maps.Polyline({ clickable: false, ...options, path: line.map(([lng, lat]) => ({ lat, lng })), map }));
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
  for (const stop of shape.stops) {
    const position = { lat: stop.at[1], lng: stop.at[0] };
    drawn.push(
      new maps.Marker({
        position,
        map,
        title: stop.name,
        zIndex: stop.tag ? 6 : 5,
        icon: {
          path: maps.SymbolPath.CIRCLE,
          scale: stop.tag ? 9 : 5.5,
          fillColor: stop.tag ? TRAIL_LINE.stitch : EDGE_COLOUR,
          fillOpacity: 1,
          strokeColor: TRAIL_LINE.colour,
          strokeWeight: stop.tag ? 5 : 3,
        },
      }),
    );
    if (stop.tag) drawn.push(mapTag(maps, map, position, stop.tag, stop.tag.startsWith('Start') ? 'start' : 'finish'));
  }
  return () => drawn.forEach(item => item.setMap(null));
}
