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

/** Label colour, and the fill it sits on. */
export const MAP_LABELS = {
  place: { colour: '#523735', on: 'land' },
  road: { colour: '#6b5a4c', on: 'road' },
  sight: { colour: '#6b5a4c', on: 'land' },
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

  // Places: names of parks and sights only, no icons to compete with our pins.
  off('poi', 'labels.icon'),
  paint('poi', 'geometry', MAP_BASE.open),
  paint('poi', 'labels.text.fill', MAP_LABELS.sight.colour),
  ...['poi.business', 'poi.government', 'poi.medical', 'poi.place_of_worship', 'poi.school', 'poi.sports_complex'].flatMap(
    place => [off(place, 'geometry'), off(place, 'labels')],
  ),
  paint('poi.park', 'geometry.fill', MAP_BASE.park),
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
