/**
 * HikeLah's base map: an old paper trail map. Parchment land, sage parks and
 * soft water stay; roads are pale ribbons in the same family, and shop, hotel
 * and road-number icons are off, so the only strong colours on the map are
 * ours (lib/trailLines.ts). docs/map-colours.md has the reasoning and
 * tests/mapColours.test.ts checks every line and label against these fills.
 */
export const MAP_BASE = {
  land: '#ebe3cd',
  open: '#e2d8b8',
  /** Nature reserves such as MacRitchie, which Google doesn't class as parks. */
  forest: '#d2d6a6',
  park: '#b9c48f',
  water: '#b9d6d0',
  road: '#f7f1e1',
  expressway: '#d8c7a3',
} as const;

/** Fills once a trail is open: the design's plain ground, with the sea and reservoirs kept faint. */
export const TRAIL_BASE = { land: '#efebdb', water: '#d6e3dd', road: '#e0d8c2' } as const;

/** Label colour, and the fill it sits on. */
export const MAP_LABELS = {
  place: { colour: '#523735', on: 'land' },
  road: { colour: '#6b5a4c', on: 'road' },
  park: { colour: '#33501a', on: 'park' },
  water: { colour: '#3a5c58', on: 'water' },
} as const satisfies Record<string, { colour: string; on: keyof typeof MAP_BASE }>;

const LABEL_HALO = '#f5f1e6';
const ROAD_EDGE = '#e0d5bb';
const EXPRESSWAY_EDGE = '#c9b68e';

const off = (featureType: string, elementType: string): google.maps.MapTypeStyle => ({
  featureType,
  elementType,
  stylers: [{ visibility: 'off' }],
});
const paint = (featureType: string, elementType: string, color: string): google.maps.MapTypeStyle => ({
  featureType,
  elementType,
  stylers: [{ color }],
});

// Applies only to maps created without a mapId. Later rules win.
export const MAP_STYLES: google.maps.MapTypeStyle[] = [
  paint('all', 'geometry', MAP_BASE.land),
  paint('all', 'labels.text.fill', MAP_LABELS.place.colour),
  paint('all', 'labels.text.stroke', LABEL_HALO),
  paint('administrative', 'geometry.stroke', '#c9b2a6'),
  paint('administrative.land_parcel', 'geometry.stroke', '#dcd2be'),
  off('administrative.land_parcel', 'labels'),
  paint('landscape.natural', 'geometry', MAP_BASE.open),
  paint('landscape.natural.landcover', 'geometry', MAP_BASE.forest),

  // Places: park names only. Shops, malls and sights compete with our pins.
  off('poi', 'labels'),
  paint('poi', 'geometry', MAP_BASE.open),
  ...['poi.business', 'poi.government', 'poi.medical', 'poi.place_of_worship', 'poi.school', 'poi.sports_complex'].map(place =>
    off(place, 'geometry'),
  ),
  paint('poi.park', 'geometry.fill', MAP_BASE.park),
  { featureType: 'poi.park', elementType: 'labels.text', stylers: [{ visibility: 'on' }] },
  paint('poi.park', 'labels.text.fill', MAP_LABELS.park.colour),

  // Roads: there to find your way, never the brightest thing on the map.
  off('road', 'labels.icon'),
  paint('road', 'geometry', MAP_BASE.road),
  paint('road', 'geometry.stroke', ROAD_EDGE),
  paint('road', 'labels.text.fill', MAP_LABELS.road.colour),
  paint('road.highway', 'geometry', MAP_BASE.expressway),
  paint('road.highway', 'geometry.stroke', EXPRESSWAY_EDGE),
  off('road.local', 'labels'),

  // MRT stations keep their icons: that's how families arrive.
  paint('transit.line', 'geometry', '#d9cdb0'),
  paint('transit.station', 'geometry', MAP_BASE.open),
  off('transit.station.airport', 'geometry'),
  off('transit.station.airport', 'labels.icon'),
  off('transit.station.bus', 'labels'),

  paint('water', 'geometry.fill', MAP_BASE.water),
  paint('water', 'labels.text.fill', MAP_LABELS.water.colour),
];

/** Around an open trail, nearby paths show from this zoom. Further out they'd be a web over the trail, so town names show instead. */
export const NEARBY_ZOOM = 14;
// From this zoom you're finding your way on the ground, so streets come back.
const STREETS_ZOOM = 16;

const PLAIN_STYLES: google.maps.MapTypeStyle[] = [
  paint('all', 'geometry', TRAIL_BASE.land),
  off('all', 'labels'),
  off('administrative', 'geometry'),
  off('road', 'geometry'),
  off('transit', 'geometry'),
  paint('water', 'geometry', TRAIL_BASE.water),
];

// A long trail spans several towns, and their names say where it runs.
const PLAIN_TOWN_STYLES: google.maps.MapTypeStyle[] = [
  ...PLAIN_STYLES,
  { featureType: 'administrative.neighborhood', elementType: 'labels.text', stylers: [{ visibility: 'on' }] },
  paint('administrative.neighborhood', 'labels.text.fill', MAP_LABELS.place.colour),
  paint('administrative.neighborhood', 'labels.text.stroke', LABEL_HALO),
];

const PLAIN_STREET_STYLES: google.maps.MapTypeStyle[] = [
  ...PLAIN_STYLES,
  { featureType: 'road', elementType: 'geometry', stylers: [{ visibility: 'simplified' }, { color: TRAIL_BASE.road }] },
  { featureType: 'road', elementType: 'labels.text', stylers: [{ visibility: 'on' }] },
  paint('road', 'labels.text.fill', MAP_LABELS.road.colour),
  paint('road', 'labels.text.stroke', LABEL_HALO),
];

/** The base map around an open trail: just the ground, with town names far out and streets close in. */
export function openTrailStyles(zoom: number): google.maps.MapTypeStyle[] {
  if (zoom >= STREETS_ZOOM) return PLAIN_STREET_STYLES;
  return zoom < NEARBY_ZOOM ? PLAIN_TOWN_STYLES : PLAIN_STYLES;
}

/** Strips the base map back around an open trail. Returns a function that puts it back. */
export function clearGround(map: google.maps.Map): () => void {
  let shown: google.maps.MapTypeStyle[] | null = null;
  const apply = () => {
    const styles = openTrailStyles(map.getZoom() ?? 0);
    if (styles !== shown) map.setOptions({ styles });
    shown = styles;
  };
  apply();
  const listener = map.addListener('zoom_changed', apply);
  return () => {
    listener.remove();
    map.setOptions({ styles: MAP_STYLES });
  };
}
