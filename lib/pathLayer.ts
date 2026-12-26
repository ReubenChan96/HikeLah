import { NEARBY_ZOOM } from '@/lib/mapStyle';
import { tilesInBounds, type PathCollection } from '@/lib/pathNetwork';
import { BIKE_ONLY, MIN_LINE_WEIGHT, NEARBY_PATH, pathLineOptions } from '@/lib/trailLines';

const OVERVIEW_URL = '/api/paths/overview';
const TILE_URL = '/api/paths/tiles';
// From this zoom (a park or two on screen) the map swaps the overview for detail tiles.
const DETAIL_ZOOM = NEARBY_ZOOM;

/**
 * 'kinds' shows each kind of path in its own look, for the "Park paths" button.
 * 'nearby' is the backdrop to an open trail: soft green bands, all alike, and nothing until you're close.
 */
export type PathLook = 'kinds' | 'nearby';

type Style = (type: string) => google.maps.Data.StyleOptions;

const typeOf = (feature: google.maps.Data.Feature) => String(feature.getProperty('type') ?? '');

// Each look is a stack of layers, bottom first: Google draws one stroke per line.
// Bike-only paths keep their dashes in both looks, so they never read as a walk.
const LOOKS: Record<PathLook, { overview: Style[]; detail: Style[] }> = {
  kinds: {
    // Far out, one quiet colour.
    overview: [() => ({ ...pathLineOptions('Footpath'), strokeOpacity: 0.7 })],
    detail: [pathLineOptions],
  },
  nearby: (() => {
    const band: Style = type => ({
      visible: type !== BIKE_ONLY,
      strokeColor: NEARBY_PATH.band,
      strokeOpacity: 1,
      strokeWeight: NEARBY_PATH.bandWeight,
    });
    const core: Style = type =>
      type === BIKE_ONLY
        ? pathLineOptions(type)
        : { strokeColor: NEARBY_PATH.colour, strokeOpacity: 1, strokeWeight: MIN_LINE_WEIGHT - 1 };
    return { overview: [], detail: [band, core] };
  })(),
};

/**
 * Every NParks path and park connector, served light by our own routes: an
 * overview for the island view, then ~4 km tiles of detail for what's on
 * screen once you zoom in (lib/pathNetwork.ts). Returns a function that takes
 * them off the map.
 */
export function drawPaths(maps: typeof google.maps, map: google.maps.Map, look: PathLook): () => void {
  const layers = (styles: Style[]) =>
    styles.map((style, i) => {
      const layer = new maps.Data();
      layer.setStyle(feature => ({ ...style(typeOf(feature)), zIndex: i, clickable: false }));
      return layer;
    });
  const overview = layers(LOOKS[look].overview);
  const detail = layers(LOOKS[look].detail);
  const requested = new Set<string>();
  let available: Set<string> | null = null;
  let cancelled = false;

  const update = () => {
    const close = (map.getZoom() ?? 0) >= DETAIL_ZOOM;
    for (const layer of overview) layer.setMap(close ? null : map);
    for (const layer of detail) layer.setMap(close ? map : null);
    const bounds = map.getBounds();
    if (!close || !bounds || !available) return;
    const sw = bounds.getSouthWest();
    const ne = bounds.getNorthEast();
    for (const id of tilesInBounds({ south: sw.lat(), west: sw.lng(), north: ne.lat(), east: ne.lng() })) {
      if (requested.has(id) || !available.has(id)) continue;
      requested.add(id);
      fetch(`${TILE_URL}/${id}`)
        .then(response => (response.ok ? response.json() : null))
        .then(collection => {
          if (collection && !cancelled) for (const layer of detail) layer.addGeoJson(collection);
        })
        .catch(() => requested.delete(id));
    }
  };

  fetch(OVERVIEW_URL)
    .then(response => (response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`))))
    .then((collection: PathCollection & { tiles?: string[] }) => {
      if (cancelled) return;
      available = new Set(collection.tiles ?? []);
      for (const layer of overview) layer.addGeoJson({ type: collection.type, features: collection.features });
      update();
    })
    .catch(err => console.error('Park paths failed to load', err));

  update();
  const listener = map.addListener('idle', update);
  return () => {
    cancelled = true;
    listener.remove();
    for (const layer of [...overview, ...detail]) layer.setMap(null);
  };
}
