import { EDGE_COLOUR, suggestedLinkStyle, TRAIL_LINE } from '@/lib/trailLines';
import type { TrailShape } from '@/lib/trailShape';
import type { Position } from '@/lib/geo';

// How the chosen trail looks, on the Explore map and on a trail's own page:
// one thick line with a white edge, ringed stops, and dots over any hole in
// the map data. Drawn above everything else on the map.

const LAYER = { edge: 10, line: 11, gap: 12 };

/** A trail's pin: a filled dot with a white edge. */
export function trailPinIcon(maps: typeof google.maps, scale: number): google.maps.Symbol {
  return {
    path: maps.SymbolPath.CIRCLE,
    scale,
    fillColor: TRAIL_LINE.colour,
    fillOpacity: 1,
    strokeColor: EDGE_COLOUR,
    strokeWeight: scale > 8 ? 3 : 2,
  };
}

/** Draws the trail and returns a function that takes it off the map. */
export function drawTrail(maps: typeof google.maps, map: google.maps.Map, shape: TrailShape): () => void {
  const drawn: (google.maps.Polyline | google.maps.Marker)[] = [];
  const add = (line: Position[], options: google.maps.PolylineOptions) =>
    drawn.push(new maps.Polyline({ clickable: false, ...options, path: line.map(([lng, lat]) => ({ lat, lng })), map }));
  // A park's many small paths get a thinner line than one linked route.
  const weight = shape.isRoute ? 5 : 4;
  const edge = { strokeColor: EDGE_COLOUR, strokeOpacity: 1, strokeWeight: weight + 4 };

  for (const line of shape.lines) {
    add(line, { ...edge, zIndex: LAYER.edge });
    add(line, { strokeColor: TRAIL_LINE.colour, strokeOpacity: 1, strokeWeight: weight, zIndex: LAYER.line });
  }
  for (const gap of shape.gaps) {
    // The route line runs straight across the hole, so cover it before dotting it.
    add(gap, { ...edge, zIndex: LAYER.gap });
    add(gap, suggestedLinkStyle());
  }
  shape.stops.forEach((stop, i) => {
    const end = i === 0 || i === shape.stops.length - 1;
    drawn.push(
      new maps.Marker({
        position: { lat: stop.at[1], lng: stop.at[0] },
        map,
        title: stop.name,
        zIndex: end ? 6 : 5,
        icon: {
          path: maps.SymbolPath.CIRCLE,
          scale: end ? 7 : 4.5,
          fillColor: EDGE_COLOUR,
          fillOpacity: 1,
          strokeColor: TRAIL_LINE.colour,
          strokeWeight: end ? 4 : 2.5,
        },
      }),
    );
  });
  return () => drawn.forEach(item => item.setMap(null));
}
