'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useGoogleMap } from '@/lib/useGoogleMap';
import { clearGround, MAP_STYLES } from '@/lib/mapStyle';
import { BIKE_ONLY, trailLineOptions, YOU } from '@/lib/trailLines';
import { drawTrail, mapTag, trailPin } from '@/lib/trailOverlay';
import { knownLines, trailShape } from '@/lib/trailShape';
import { haversineKm } from '@/lib/weather';
import OsmCredit from '@/components/OsmCredit';
import type { Bounds, LatLng } from '@/lib/geo';
import { trailBounds, type TrailTrackCollection } from '@/lib/trailTracks';
import { drawPaths } from '@/lib/pathLayer';
import type { TrailStation } from '@/app/api/trail-stations/route';
import type { ExploreTrail } from '@/lib/explore';
import { boundsOf, type Position } from '@/lib/geo';
import { routesByTrail, type RouteCollection, type RouteSummary } from '@/lib/buildRoutes';

const SINGAPORE_CENTRE = { lat: 1.3521, lng: 103.8198 };
const TRAIL_TRACKS_URL = '/api/trail-tracks';
const ROUTES_URL = '/api/routes';
const STATIONS_URL = '/api/trail-stations';

// Trails you could choose. The chosen one is wider, with a white edge (lib/trailOverlay.ts).
const TRAIL_WEIGHT = 5;
// Higher draws on top, over the park paths (lib/pathLayer.ts) and under the chosen trail (lib/trailOverlay.ts).
const LAYER = { tracks: 2, routes: 3 };

/** Close enough to tell two paths apart. */
const WALK_ZOOM = 17;
/** "Near me" always shows this much around the user, in degrees (about 800 m), so it never zooms right in. */
const NEAR_AROUND = 0.007;
/** Further than this from the nearest trail, the map shows the trails without the user: they're abroad. */
const NEAR_WITHIN_KM = 50;

export interface You extends LatLng {
  /** Metres. Null draws no circle. */
  accuracy: number | null;
  /** The position may be wrong, so the dot fades. */
  faded: boolean;
}

export type WalkCamera = 'trail' | 'you' | 'free';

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
  /** The user's position while only the trails near them show, so the map frames both. */
  near: LatLng | null;
  /** Where the user is, once they ask: a pin, and a circle for how sure the phone is. */
  you: You | null;
  /** What the camera does on a walk: show the whole trail, follow the user, or stay where they dragged it. Null when no walk is on. */
  camera: WalkCamera | null;
  /** Someone dragged the map. */
  onDrag: () => void;
  /** Tag the nearest MRT stations around an open trail. Off while the map is only a strip on a phone. */
  showStations: boolean;
  /** Every NParks path, under our trails. Off until someone asks for it. */
  showPaths: boolean;
  onSelect: (id: number) => void;
  onTrailLines: (bounds: Record<string, Bounds>) => void;
  /** Linked routes, by trail name, and the box around each one. */
  onRoutes: (routes: Record<string, RouteSummary>, bounds: Record<string, Bounds>) => void;
  /** Every line we have for the chosen trail, or null while they load. Empty when there are none, or they won't load. */
  onLines: (lines: Position[][] | null) => void;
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
  near,
  you,
  camera,
  onDrag,
  showStations,
  showPaths,
  onSelect,
  onTrailLines,
  onRoutes,
  onLines,
}: ExploreMapProps) {
  const [routeLayer, setRouteLayer] = useState<google.maps.Data | null>(null);
  const [tracks, setTracks] = useState<TrailTrackCollection | null>(null);
  const [routes, setRoutes] = useState<RouteCollection | null>(null);
  const [failed, setFailed] = useState({ tracks: false, routes: false });
  const onRoutesRef = useRef(onRoutes);
  onRoutesRef.current = onRoutes;
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const mapsRef = useRef<typeof google.maps | null>(null);
  const markersRef = useRef(new Map<number, google.maps.Marker>());
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onTrailLinesRef = useRef(onTrailLines);
  onTrailLinesRef.current = onTrailLines;
  const onDragRef = useRef(onDrag);
  onDragRef.current = onDrag;
  const onLinesRef = useRef(onLines);
  onLinesRef.current = onLines;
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
          // So a trail fills the space it has, not the nearest whole zoom level.
          isFractionalZoomEnabled: true,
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
        setTracks(collection);
        onTrailLinesRef.current(trailBounds(collection));
      })
      .catch(err => {
        console.error('Trail lines failed to load', err);
        if (!cancelled) setFailed(f => ({ ...f, tracks: true }));
      });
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

  // Linked routes: one continuous line per walk, drawn over the park paths.
  useEffect(() => {
    const maps = mapsRef.current;
    if (!map || !maps) return;
    const layer = new maps.Data({ map });
    let cancelled = false;
    fetch(ROUTES_URL)
      .then(response => (response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`))))
      .then((collection: RouteCollection) => {
        if (cancelled) return;
        // Stops and gaps only show on the chosen trail, which trailOverlay draws.
        layer.addGeoJson({ type: collection.type, features: collection.features.filter(f => f.properties.kind === 'route') });
        const byTrail = routesByTrail(collection.routes);
        const bounds: Record<string, Bounds> = {};
        for (const feature of collection.features) {
          const { kind, trail, id } = feature.properties;
          if (kind !== 'route' || byTrail[trail]?.id !== id) continue;
          const box = boundsOf(feature.geometry.coordinates as Position[]);
          if (box) bounds[trail] = box;
        }
        setRoutes(collection);
        setRouteLayer(layer);
        onRoutesRef.current(byTrail, bounds);
      })
      .catch(err => {
        console.error('Routes failed to load', err);
        if (!cancelled) setFailed(f => ({ ...f, routes: true }));
      });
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

  // With nothing chosen, every trail in the filters shows as one thin line.
  useEffect(() => {
    if (!routeLayer) return;
    const visibleNames = new Set(trails.filter(t => visibleIds.has(t.id)).map(t => t.name));
    routeLayer.setStyle(feature => ({
      visible: !selected && visibleNames.has(String(feature.getProperty('trail'))),
      ...trailLineOptions(TRAIL_WEIGHT),
      zIndex: LAYER.routes,
    }));
  }, [routeLayer, trails, visibleIds, selected]);

  // OpenStreetMap's licence asks for its credit wherever a line traced on its
  // paths shows: the chosen trail, or any trail in the filters when none is chosen.
  const osmShowing = useMemo(() => {
    if (selected) return false;
    const visibleNames = new Set(trails.filter(t => visibleIds.has(t.id)).map(t => t.name));
    return (routes?.routes ?? []).some(r => r.osm && visibleNames.has(r.trail));
  }, [routes, trails, visibleIds, selected]);

  // The same for trails without a linked route, which show their park's paths.
  // Bike-only paths never look like part of a walk, so only "Park paths" shows them.
  const routeTrails = useMemo(() => new Set(Object.keys(routes ? routesByTrail(routes.routes) : {})), [routes]);
  useEffect(() => {
    if (!map) return;
    const visibleNames = new Set(trails.filter(t => visibleIds.has(t.id)).map(t => t.name));
    map.data.setStyle(feature => ({
      visible:
        !selected &&
        feature.getProperty('type') !== BIKE_ONLY &&
        trailsOf(feature).some(name => visibleNames.has(name) && !routeTrails.has(name)),
      ...trailLineOptions(TRAIL_WEIGHT),
      zIndex: LAYER.tracks,
    }));
  }, [map, trails, visibleIds, selected, routeTrails]);

  // The chosen trail, over everything else.
  const selectedName = selected?.name ?? null;
  const chosen = useMemo(
    () => (selectedName ? trailShape(selectedName, tracks, routes) : null),
    [selectedName, tracks, routes],
  );
  // Without a key there's no map, and the map is what loads them.
  const settled = !apiKey || ((tracks !== null || failed.tracks) && (routes !== null || failed.routes));
  useEffect(() => {
    onLinesRef.current(selectedName && settled ? knownLines(selectedName, tracks, routes) : null);
  }, [selectedName, settled, tracks, routes]);
  useEffect(() => {
    const maps = mapsRef.current;
    if (!map || !maps || !chosen) return;
    const undo = [clearGround(map), drawPaths(maps, map, 'nearby'), drawTrail(maps, map, chosen)];
    return () => undo.forEach(fn => fn());
  }, [map, chosen]);

  // Google's own names go once a trail is open, so tag its nearest stations.
  const [stations, setStations] = useState<Record<string, TrailStation[]> | null>(null);
  const wantStations = chosen !== null && showStations;
  useEffect(() => {
    if (!wantStations || stations) return;
    fetch(STATIONS_URL)
      .then(response => (response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`))))
      .then(setStations)
      .catch(err => console.error('MRT stations failed to load', err));
  }, [wantStations, stations]);
  useEffect(() => {
    const maps = mapsRef.current;
    if (!map || !maps || !wantStations || !selectedName) return;
    const tags = (stations?.[selectedName] ?? []).map(s => mapTag(maps, map, { lat: s.lat, lng: s.lng }, s.station, 'mrt', 'on'));
    return () => tags.forEach(tag => tag.setMap(null));
  }, [map, wantStations, selectedName, stations]);

  // One pin per trail.
  useEffect(() => {
    const maps = mapsRef.current;
    if (!map || !maps) return;
    const markers = markersRef.current;
    for (const trail of trails) {
      const marker = new maps.Marker({ map, title: trail.name, ...trailPin(maps), visible: false });
      marker.addListener('click', () => onSelectRef.current(trail.id));
      markers.set(trail.id, marker);
    }
    return () => {
      for (const marker of markers.values()) marker.setMap(null);
      markers.clear();
    };
  }, [map, trails]);

  // Choosing one hides the rest. A chosen trail with a linked route shows its
  // stops instead, so its pin steps aside too.
  const pinHidden = Boolean(chosen?.isRoute);
  useEffect(() => {
    const maps = mapsRef.current;
    if (!map || !maps) return;
    for (const [id, marker] of markersRef.current) {
      const pin = pins[id];
      const isSelected = selected?.id === id;
      marker.setVisible(Boolean(pin) && (selected ? isSelected && !pinHidden : visibleIds.has(id)));
      if (pin) marker.setPosition(pin);
      const { icon, label } = trailPin(maps, isSelected);
      marker.setIcon(icon);
      marker.setLabel(label);
      marker.setZIndex(isSelected ? 10 : 1);
    }
  }, [map, pins, visibleIds, selected, pinHidden]);

  // Move the camera to the selected trail, keeping it clear of the sheet.
  const selectedId = selected?.id ?? null;
  const selectedBounds = selected ? trailLines[selected.name] : undefined;
  const selectedPin = selectedId !== null ? pins[selectedId] : null;
  const walkerHasCamera = camera === 'you' || camera === 'free';
  useEffect(() => {
    if (!map || selectedId === null || walkerHasCamera) return;
    // Room for the name tags above and below the trail (lib/trailOverlay.ts), but
    // never pad away the whole map: keep at least 90px of it for the trail.
    const height = map.getDiv().offsetHeight;
    const bottom = Math.max(0, Math.min(insets.bottom + 44, height - insets.top - 20 - 90));
    const padding = { top: insets.top + 20, right: 32, bottom, left: 32 };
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
  }, [map, selectedId, selectedBounds, selectedPin?.lat, selectedPin?.lng, insets.top, insets.bottom, walkerHasCamera]);

  // With nothing selected, show every visible pin, and the user when they asked what's near.
  const visibleKey = [...visibleIds].sort((a, b) => a - b).join(',');
  const pinsReady = Object.keys(trailLines).length > 0;
  useEffect(() => {
    const maps = mapsRef.current;
    if (!map || !maps || selectedId !== null) return;
    const bounds = new maps.LatLngBounds();
    let count = 0;
    let nearestKm = Infinity;
    for (const id of visibleIds) {
      const pin = pins[id];
      if (pin) {
        bounds.extend(pin);
        count++;
        if (near) nearestKm = Math.min(nearestKm, haversineKm(near.lat, near.lng, pin.lat, pin.lng));
      }
    }
    if (count === 0) return;
    if (near && nearestKm <= NEAR_WITHIN_KM) {
      bounds.extend({ lat: near.lat - NEAR_AROUND, lng: near.lng - NEAR_AROUND });
      bounds.extend({ lat: near.lat + NEAR_AROUND, lng: near.lng + NEAR_AROUND });
    }
    map.fitBounds(bounds, { top: insets.top + 24, right: 32, bottom: insets.bottom + 24, left: 32 });
    if (count === 1 && !near) map.setZoom(Math.min(map.getZoom() ?? 15, 15));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, visibleKey, selectedId, pinsReady, near]);

  // Where the user is, once they ask. Made once, then moved, so it doesn't blink on a walk.
  const hasYou = you !== null;
  const youRef = useRef<{ dot: google.maps.Marker; circle: google.maps.Circle } | null>(null);
  useEffect(() => {
    const maps = mapsRef.current;
    if (!map || !maps || !hasYou) return;
    const dot = new maps.Marker({
      map,
      title: 'You are here',
      zIndex: 20,
      icon: {
        path: maps.SymbolPath.CIRCLE,
        scale: 9,
        fillColor: YOU.colour,
        fillOpacity: 1,
        strokeColor: YOU.ring,
        strokeWeight: 4,
      },
    });
    const circle = new maps.Circle({
      map,
      clickable: false,
      zIndex: 19,
      fillColor: YOU.colour,
      fillOpacity: 0.14,
      strokeColor: YOU.colour,
      strokeOpacity: 0.5,
      strokeWeight: 1,
    });
    youRef.current = { dot, circle };
    return () => {
      dot.setMap(null);
      circle.setMap(null);
      youRef.current = null;
    };
  }, [map, hasYou]);
  useEffect(() => {
    if (!you || !youRef.current) return;
    const { dot, circle } = youRef.current;
    dot.setPosition({ lat: you.lat, lng: you.lng });
    dot.setOpacity(you.faded ? 0.5 : 1);
    circle.setCenter({ lat: you.lat, lng: you.lng });
    circle.setRadius(you.accuracy ?? 0);
    circle.setVisible(you.accuracy !== null);
  }, [map, you]);

  // On a walk the map keeps the user in the middle, until they drag it.
  const following = camera === 'you';
  useEffect(() => {
    if (!map || !following) return;
    if ((map.getZoom() ?? 0) < WALK_ZOOM - 1) map.setZoom(WALK_ZOOM);
  }, [map, following]);
  useEffect(() => {
    if (map && following && you) map.panTo({ lat: you.lat, lng: you.lng });
  }, [map, following, you]);
  useEffect(() => {
    if (!map) return;
    const listener = map.addListener('dragstart', () => onDragRef.current());
    return () => listener.remove();
  }, [map]);

  // An open trail with a line brings its own nearby paths.
  const kindsShown = showPaths && !chosen;
  useEffect(() => {
    const maps = mapsRef.current;
    if (!map || !maps || !kindsShown) return;
    return drawPaths(maps, map, 'kinds');
  }, [map, kindsShown]);

  if (!apiKey) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-brand-pale p-6 text-center text-sm text-brand-dark">
        The map needs a Google Maps key, so it can&apos;t show here. The trail list still works.
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" aria-label="Map of trails" role="region" />
      {(chosen?.osm || osmShowing) && (
        // Top left, under the search bar: on phones the sheet covers the bottom.
        <OsmCredit
          className="absolute left-2 rounded bg-white/90 px-1.5 py-0.5 text-[11px] text-ink"
          style={{ top: insets.top + 8 }}
        />
      )}
    </div>
  );
}
