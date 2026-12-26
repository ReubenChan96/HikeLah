'use client';

import { useEffect, useRef, useState } from 'react';
import { useGoogleMap } from '@/lib/useGoogleMap';
import { MAP_STYLES } from '@/lib/mapStyle';
import { BIKE_ONLY, trailLineColour } from '@/lib/trailLines';
import type { Bounds, LatLng } from '@/lib/geo';
import { trailBounds, type TrailTrackCollection } from '@/lib/trailTracks';
import { tilesInBounds, type PathCollection } from '@/lib/pathNetwork';
import type { ExploreTrail } from '@/lib/explore';
import { boundsOf, type Position } from '@/lib/geo';
import { routesByTrail, type RouteCollection, type RouteSummary } from '@/lib/buildRoutes';

const SINGAPORE_CENTRE = { lat: 1.3521, lng: 103.8198 };
const TRAIL_TRACKS_URL = '/api/trail-tracks';
const ROUTES_URL = '/api/routes';
const PATHS_OVERVIEW_URL = '/api/paths/overview';
const PATHS_TILE_URL = '/api/paths/tiles';
// From this zoom (a park or two on screen) the map swaps the overview for detail tiles.
const DETAIL_ZOOM = 14;

const COLOURS = {
  pin: '#3D550C',
  selected: '#D9480F',
  line: '#4A7212',
  you: '#1A73E8',
};

export interface MapInsets {
  top: number;
  bottom: number;
}

interface ExploreMapProps {
  apiKey: string;
  trails: ExploreTrail[];
  visibleIds: Set<number>;
  pins: Record<number, LatLng | null>;
  selected: ExploreTrail | null;
  trailLines: Record<string, Bounds>;
  /** Space the bottom sheet and floating buttons cover, so fitted views stay visible. */
  insets: MapInsets;
  userLocation: LatLng | null;
  /** Every NParks path, faint, under our trails. */
  showPaths: boolean;
  onSelect: (id: number) => void;
  onTrailLines: (bounds: Record<string, Bounds>) => void;
  /** Linked routes, by trail name, and the box around each one. */
  onRoutes: (routes: Record<string, RouteSummary>, bounds: Record<string, Bounds>) => void;
}

function pinIcon(maps: typeof google.maps, selected: boolean): google.maps.Symbol {
  return {
    path: maps.SymbolPath.CIRCLE,
    scale: selected ? 11 : 8,
    fillColor: selected ? COLOURS.selected : COLOURS.pin,
    fillOpacity: 1,
    strokeColor: '#FFFFFF',
    strokeWeight: selected ? 3 : 2,
  };
}

function trailsOf(feature: google.maps.Data.Feature): string[] {
  const trails = feature.getProperty('trails');
  return Array.isArray(trails) ? trails.filter((t): t is string => typeof t === 'string') : [];
}

export default function ExploreMap({
  apiKey,
  trails,
  visibleIds,
  pins,
  selected,
  trailLines,
  insets,
  userLocation,
  showPaths,
  onSelect,
  onTrailLines,
  onRoutes,
}: ExploreMapProps) {
  const [routeLayer, setRouteLayer] = useState<google.maps.Data | null>(null);
  const [routeTrails, setRouteTrails] = useState<Set<string>>(new Set());
  const onRoutesRef = useRef(onRoutes);
  onRoutesRef.current = onRoutes;
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const mapsRef = useRef<typeof google.maps | null>(null);
  const markersRef = useRef(new Map<number, google.maps.Marker>());
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onTrailLinesRef = useRef(onTrailLines);
  onTrailLinesRef.current = onTrailLines;
  const lookupRef = useRef({ trails, visibleIds });
  lookupRef.current = { trails, visibleIds };

  const containerRef = useGoogleMap(
    apiKey,
    (maps, element) => {
      mapsRef.current = maps;
      const desktop = window.matchMedia('(min-width: 1024px)').matches;
      setMap(
        new maps.Map(element, {
          center: SINGAPORE_CENTRE,
          zoom: 11,
          styles: MAP_STYLES,
          disableDefaultUI: true,
          zoomControl: desktop,
          clickableIcons: false,
          // The map fills the screen on phones, so one finger pans it.
          // There is no page scroll for it to fight with.
          gestureHandling: 'greedy',
        }),
      );
    },
    [],
  );

  // Our trails' lines: a small file built from the NParks Tracks dataset.
  useEffect(() => {
    if (!map) return;
    let cancelled = false;
    fetch(TRAIL_TRACKS_URL)
      .then(response => (response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`))))
      .then((collection: TrailTrackCollection) => {
        if (cancelled) return;
        map.data.addGeoJson(collection);
        onTrailLinesRef.current(trailBounds(collection));
      })
      .catch(err => console.error('Trail lines failed to load', err));
    const listener = map.data.addListener('click', (event: google.maps.Data.MouseEvent) => {
      const names = trailsOf(event.feature);
      const { trails: all, visibleIds: visible } = lookupRef.current;
      const trail = all.find(t => names.includes(t.name) && visible.has(t.id)) ?? all.find(t => names.includes(t.name));
      if (trail) onSelectRef.current(trail.id);
    });
    return () => {
      cancelled = true;
      listener.remove();
    };
  }, [map]);

  // Linked routes: one continuous line per walk, drawn over the park lines.
  useEffect(() => {
    const maps = mapsRef.current;
    if (!map || !maps) return;
    const layer = new maps.Data({ map });
    let cancelled = false;
    fetch(ROUTES_URL)
      .then(response => (response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`))))
      .then((collection: RouteCollection) => {
        if (cancelled) return;
        layer.addGeoJson({ type: collection.type, features: collection.features });
        const byTrail = routesByTrail(collection.routes);
        const bounds: Record<string, Bounds> = {};
        for (const feature of collection.features) {
          const { kind, trail, id } = feature.properties;
          if (kind !== 'route' || byTrail[trail]?.id !== id) continue;
          const box = boundsOf(feature.geometry.coordinates as Position[]);
          if (box) bounds[trail] = box;
        }
        setRouteTrails(new Set(Object.keys(byTrail)));
        setRouteLayer(layer);
        onRoutesRef.current(byTrail, bounds);
      })
      .catch(err => console.error('Routes failed to load', err));
    const listener = layer.addListener('click', (event: google.maps.Data.MouseEvent) => {
      const name = event.feature.getProperty('trail');
      const trail = lookupRef.current.trails.find(t => t.name === name);
      if (trail) onSelectRef.current(trail.id);
    });
    return () => {
      cancelled = true;
      listener.remove();
      layer.setMap(null);
    };
  }, [map]);

  useEffect(() => {
    const maps = mapsRef.current;
    if (!routeLayer || !maps) return;
    const visibleNames = new Set(trails.filter(t => visibleIds.has(t.id)).map(t => t.name));
    routeLayer.setStyle(feature => {
      const trail = feature.getProperty('trail');
      const kind = feature.getProperty('kind');
      const isSelected = selected?.name === trail;
      if (kind === 'stop') {
        return {
          visible: isSelected,
          title: String(feature.getProperty('name') ?? ''),
          zIndex: 5,
          icon: {
            path: maps.SymbolPath.CIRCLE,
            scale: 5,
            fillColor: '#FFFFFF',
            fillOpacity: 1,
            strokeColor: COLOURS.selected,
            strokeWeight: 3,
          },
        };
      }
      const visible = isSelected || (!selected && visibleNames.has(String(trail)));
      // A gap is a straight link where the map data has a hole: drawn faint.
      const gap = kind === 'gap';
      return {
        visible,
        strokeColor: isSelected ? COLOURS.selected : COLOURS.line,
        strokeWeight: isSelected ? (gap ? 3 : 6) : gap ? 2 : 4,
        strokeOpacity: gap ? 0.35 : 0.95,
        zIndex: isSelected ? 4 : 3,
      };
    });
  }, [routeLayer, trails, visibleIds, selected]);

  // Line colours follow the filters and the selected trail. A trail with a
  // linked route shows the route instead of every path in its park.
  useEffect(() => {
    if (!map) return;
    const visibleNames = new Set(trails.filter(t => visibleIds.has(t.id)).map(t => t.name));
    map.data.setStyle(feature => {
      const names = trailsOf(feature);
      // Paths NParks closes to walkers (mostly bike trails) stay grey even on
      // the selected trail, so they never read as part of the walk.
      if (feature.getProperty('type') === BIKE_ONLY) {
        const shown = selected ? names.includes(selected.name) : names.some(name => visibleNames.has(name));
        return { visible: shown, strokeColor: trailLineColour(BIKE_ONLY), strokeWeight: 2.5, strokeOpacity: 0.9, zIndex: 2 };
      }
      if (names.length > 0 && names.every(name => routeTrails.has(name))) {
        return {
          visible: Boolean(selected && names.includes(selected.name)),
          strokeColor: COLOURS.line,
          strokeWeight: 2,
          strokeOpacity: 0.35,
          zIndex: 2,
        };
      }
      if (selected && names.includes(selected.name)) {
        return { strokeColor: COLOURS.selected, strokeWeight: 6, strokeOpacity: 0.95, zIndex: 3 };
      }
      const visible = names.some(name => visibleNames.has(name));
      return {
        visible,
        strokeColor: COLOURS.line,
        strokeWeight: selected ? 2.5 : 3.5,
        strokeOpacity: selected ? 0.5 : 0.85,
        zIndex: 2,
      };
    });
  }, [map, trails, visibleIds, selected, routeTrails]);

  // One pin per trail.
  useEffect(() => {
    const maps = mapsRef.current;
    if (!map || !maps) return;
    const markers = markersRef.current;
    for (const trail of trails) {
      const marker = new maps.Marker({ map, title: trail.name, icon: pinIcon(maps, false), visible: false });
      marker.addListener('click', () => onSelectRef.current(trail.id));
      markers.set(trail.id, marker);
    }
    return () => {
      for (const marker of markers.values()) marker.setMap(null);
      markers.clear();
    };
  }, [map, trails]);

  useEffect(() => {
    const maps = mapsRef.current;
    if (!map || !maps) return;
    for (const [id, marker] of markersRef.current) {
      const pin = pins[id];
      const isSelected = selected?.id === id;
      marker.setVisible(Boolean(pin) && (visibleIds.has(id) || isSelected));
      if (pin) marker.setPosition(pin);
      marker.setIcon(pinIcon(maps, isSelected));
      marker.setZIndex(isSelected ? 10 : 1);
    }
  }, [map, pins, visibleIds, selected]);

  // Move the camera to the selected trail, keeping it clear of the sheet.
  const selectedId = selected?.id ?? null;
  const selectedBounds = selected ? trailLines[selected.name] : undefined;
  const selectedPin = selectedId !== null ? pins[selectedId] : null;
  useEffect(() => {
    if (!map || selectedId === null) return;
    // Never pad away the whole map: keep at least 160px of it for the trail.
    const height = map.getDiv().offsetHeight;
    const bottom = Math.max(0, Math.min(insets.bottom + 24, height - insets.top - 16 - 160));
    const padding = { top: insets.top + 16, right: 24, bottom, left: 24 };
    if (selectedBounds) {
      map.fitBounds(
        { south: selectedBounds.south, west: selectedBounds.west, north: selectedBounds.north, east: selectedBounds.east },
        padding,
      );
    } else if (selectedPin) {
      map.setZoom(15);
      map.panTo(selectedPin);
      map.panBy(0, (bottom - padding.top) / 2);
    }
    // Refit when the selection, its lines or the sheet's stop change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, selectedId, selectedBounds, selectedPin?.lat, selectedPin?.lng, insets.top, insets.bottom]);

  // With nothing selected, show every visible pin.
  const visibleKey = [...visibleIds].sort((a, b) => a - b).join(',');
  const pinsReady = Object.keys(trailLines).length > 0;
  useEffect(() => {
    const maps = mapsRef.current;
    if (!map || !maps || selectedId !== null) return;
    const bounds = new maps.LatLngBounds();
    let count = 0;
    for (const id of visibleIds) {
      const pin = pins[id];
      if (pin) {
        bounds.extend(pin);
        count++;
      }
    }
    if (count === 0) return;
    map.fitBounds(bounds, { top: insets.top + 24, right: 32, bottom: insets.bottom + 24, left: 32 });
    if (count === 1) map.setZoom(Math.min(map.getZoom() ?? 15, 15));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, visibleKey, selectedId, pinsReady]);

  // Where the user is, once they ask.
  useEffect(() => {
    const maps = mapsRef.current;
    if (!map || !maps || !userLocation) return;
    const marker = new maps.Marker({
      map,
      position: userLocation,
      title: 'You are here',
      zIndex: 20,
      icon: {
        path: maps.SymbolPath.CIRCLE,
        scale: 7,
        fillColor: COLOURS.you,
        fillOpacity: 1,
        strokeColor: '#FFFFFF',
        strokeWeight: 3,
      },
    });
    return () => marker.setMap(null);
  }, [map, userLocation]);

  // Every NParks path and park connector, served light by our own routes:
  // an overview for the island view, then ~4 km tiles of detail for what's
  // on screen once you zoom in (see lib/pathNetwork.ts).
  useEffect(() => {
    const maps = mapsRef.current;
    if (!map || !maps || !showPaths) return;
    const styleFor = (opacity: number) => (feature: google.maps.Data.Feature): google.maps.Data.StyleOptions => {
      const type = feature.getProperty('type');
      return {
        strokeColor: trailLineColour(typeof type === 'string' ? type : ''),
        strokeWeight: 1.5,
        strokeOpacity: opacity,
        zIndex: 1,
        clickable: false,
      };
    };
    const overview = new maps.Data();
    overview.setStyle(styleFor(0.45));
    const detail = new maps.Data();
    detail.setStyle(styleFor(0.7));
    const requested = new Set<string>();
    let available: Set<string> | null = null;
    let cancelled = false;

    fetch(PATHS_OVERVIEW_URL)
      .then(response => (response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`))))
      .then((collection: PathCollection & { tiles?: string[] }) => {
        if (cancelled) return;
        available = new Set(collection.tiles ?? []);
        overview.addGeoJson({ type: collection.type, features: collection.features });
        update();
      })
      .catch(err => console.error('Park paths failed to load', err));

    const update = () => {
      const close = (map.getZoom() ?? 0) >= DETAIL_ZOOM;
      overview.setMap(close ? null : map);
      detail.setMap(close ? map : null);
      const bounds = map.getBounds();
      if (!close || !bounds || !available) return;
      const sw = bounds.getSouthWest();
      const ne = bounds.getNorthEast();
      for (const id of tilesInBounds({ south: sw.lat(), west: sw.lng(), north: ne.lat(), east: ne.lng() })) {
        if (requested.has(id) || !available.has(id)) continue;
        requested.add(id);
        fetch(`${PATHS_TILE_URL}/${id}`)
          .then(response => (response.ok ? response.json() : null))
          .then(collection => {
            if (collection && !cancelled) detail.addGeoJson(collection);
          })
          .catch(() => requested.delete(id));
      }
    };
    update();
    const listener = map.addListener('idle', update);
    return () => {
      cancelled = true;
      listener.remove();
      overview.setMap(null);
      detail.setMap(null);
    };
  }, [map, showPaths]);

  if (!apiKey) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-brand-pale p-6 text-center text-sm text-brand-dark">
        The map needs a Google Maps key, so it can&apos;t show here. The trail list still works.
      </div>
    );
  }

  return <div ref={containerRef} className="h-full w-full" aria-label="Map of trails" role="region" />;
}
