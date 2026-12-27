'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Bounds, LatLng } from '@/lib/geo';
import { FILTER_GROUPS, filterTrails } from '@/lib/filters';
import { OSM_CREDIT, openDataCredit } from '@/lib/openDataSources';
import { formatDistanceAway, sortByDistance, type ExploreTrail } from '@/lib/explore';
import { trailPin } from '@/lib/trailNavigation';
import { haversineKm } from '@/lib/weather';
import { LIST_STOPS, MAP_STRIP_PX, shownHeight, TRAIL_STOPS, type SheetSnap } from '@/lib/sheet';
import { isAtStart } from '@/lib/trailWalk';
import { track } from '@/lib/analytics';
import MapKey from '@/components/MapKey';
import BottomSheet from './BottomSheet';
import ExploreMap, { type MapInsets } from './ExploreMap';
import TrailDirections from './TrailDirections';
import TrailListItem from './TrailListItem';
import TrailPreview from './TrailPreview';
import type { RouteSummary } from '@/lib/buildRoutes';

interface ExploreViewProps {
  trails: ExploreTrail[];
  apiKey: string;
  initialTrailId: number | null;
  initialFilters: string[];
}

type Locating = 'idle' | 'busy' | 'failed';

// Keeps the selected trail and filters in the address bar, so a link or the
// back button from a trail page returns to the same view.
function writeUrl(trailId: number | null, filters: string[]) {
  const params = new URLSearchParams(window.location.search);
  if (trailId !== null) params.set('trail', String(trailId));
  else params.delete('trail');
  if (filters.length) params.set('f', filters.join(','));
  else params.delete('f');
  const query = params.toString();
  window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
}

const chip =
  'flex-none rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-dark';

export default function ExploreView({ trails, apiKey, initialTrailId, initialFilters }: ExploreViewProps) {
  const [filters, setFilters] = useState<string[]>(initialFilters);
  const [selectedId, setSelectedId] = useState<number | null>(initialTrailId);
  const [snap, setSnap] = useState<SheetSnap>(initialTrailId !== null ? 'half' : 'peek');
  const [trailLines, setTrailLines] = useState<Record<string, Bounds>>({});
  // Linked routes (lib/routes.ts): a trail with one is framed by its route.
  const [routes, setRoutes] = useState<{ byTrail: Record<string, RouteSummary>; bounds: Record<string, Bounds> }>({
    byTrail: {},
    bounds: {},
  });
  const framing = useMemo(() => ({ ...trailLines, ...routes.bounds }), [trailLines, routes.bounds]);
  const [userLocation, setUserLocation] = useState<LatLng | null>(null);
  // The same, but only used to tell that someone has reached a trail's start.
  const [here, setHere] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState<Locating>('idle');
  const [showPaths, setShowPaths] = useState(false);
  const sheetAreaRef = useRef<HTMLDivElement>(null);

  const selected = trails.find(t => t.id === selectedId) ?? null;
  const visible = useMemo(() => filterTrails(trails, filters), [trails, filters]);
  const visibleIds = useMemo(() => new Set(visible.map(t => t.id)), [visible]);

  const pins = useMemo(() => {
    const result: Record<number, LatLng | null> = {};
    for (const t of trails) result[t.id] = trailPin(t.name, t.storedPoint);
    return result;
  }, [trails]);

  const ordered = useMemo(
    () => (userLocation ? sortByDistance(visible, pins, userLocation) : visible),
    [visible, pins, userLocation],
  );

  const away = useCallback(
    (id: number) => {
      const pin = pins[id];
      if (!userLocation || !pin) return null;
      return `${formatDistanceAway(haversineKm(userLocation.lat, userLocation.lng, pin.lat, pin.lng))} away`;
    },
    [pins, userLocation],
  );

  useEffect(() => writeUrl(selectedId, filters), [selectedId, filters]);

  // How much of the map the sheet covers, so the camera fits trails above it.
  // Worked out during render, so a selection and its sheet stop arrive together.
  const [areaHeight, setAreaHeight] = useState<number | null>(null);
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const area = sheetAreaRef.current;
    if (!area) return;
    const query = window.matchMedia('(min-width: 1024px)');
    const update = () => {
      setAreaHeight(area.offsetHeight);
      setDesktop(query.matches);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(area);
    query.addEventListener('change', update);
    return () => {
      observer.disconnect();
      query.removeEventListener('change', update);
    };
  }, []);
  const stops = selected ? TRAIL_STOPS : LIST_STOPS;
  // An open trail leaves a strip of map on phones, so the map's buttons step aside.
  const mapButtons = desktop || !selected || snap === 'peek';
  const insets = useMemo<MapInsets>(() => {
    if (desktop || areaHeight === null) return { top: 64, bottom: desktop ? 0 : LIST_STOPS.peek };
    return { top: mapButtons ? 64 : 24, bottom: shownHeight(snap, areaHeight - MAP_STRIP_PX, stops) };
  }, [desktop, areaHeight, snap, stops, mapButtons]);

  const select = useCallback((id: number) => {
    setSelectedId(id);
    // Half way, so the trail shows on the map above its details.
    setSnap('half');
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedId(null);
    setSnap('half');
  }, []);

  useEffect(() => {
    if (selectedId === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') clearSelection();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedId, clearSelection]);

  // If they've already allowed location, notice when they're at the start. This never asks.
  useEffect(() => {
    if (selectedId === null || !navigator.permissions || !navigator.geolocation) return;
    let cancelled = false;
    navigator.permissions
      .query({ name: 'geolocation' })
      .then(permission => {
        if (cancelled || permission.state !== 'granted') return;
        navigator.geolocation.getCurrentPosition(
          position => {
            if (!cancelled) setHere({ lat: position.coords.latitude, lng: position.coords.longitude });
          },
          () => {},
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const selectedRoute = selected ? routes.byTrail[selected.name] ?? null : null;
  // Only once both files are in, so a slow or failed load doesn't read as a missing route.
  const linesLoaded = Object.keys(trailLines).length > 0 && Object.keys(routes.byTrail).length > 0;
  const missingLine = Boolean(selected && linesLoaded && !framing[selected.name]);
  const routeStart = selectedRoute?.stops[0]?.at;
  const startPoint = routeStart ? { lat: routeStart[1], lng: routeStart[0] } : selected ? pins[selected.id] : null;
  const arrived = isAtStart(here ?? userLocation, startPoint);

  function toggleFilter(value: string) {
    const next = filters.includes(value) ? filters.filter(f => f !== value) : [...filters, value];
    setFilters(next);
    if (next.length > 0) track('trails_filtered', { filters: next, results: filterTrails(trails, next).length });
  }

  function locate() {
    if (!navigator.geolocation) {
      setLocating('failed');
      return;
    }
    setLocating('busy');
    navigator.geolocation.getCurrentPosition(
      position => {
        setUserLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
        setLocating('idle');
      },
      () => setLocating('failed'),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }

  // An open trail brings its own header: the photo, with the way back on it.
  const header = selected ? null : (
    <div className="flex items-center justify-between gap-2 px-4 pb-2">
      <p className="text-lg font-bold text-ink">
        <span aria-live="polite">
          {visible.length === trails.length ? `${trails.length} trails` : `${visible.length} of ${trails.length} trails`}
        </span>
        {userLocation && <span className="ml-2 text-sm font-normal text-gray-500">nearest first</span>}
      </p>
      <button
        type="button"
        onClick={() => setSnap(snap === 'full' ? 'peek' : 'full')}
        className="inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-brand-dark ring-1 ring-brand-dark/15 lg:hidden"
      >
        <i className={`fas ${snap === 'full' ? 'fa-map' : 'fa-list'}`} aria-hidden="true" />
        {snap === 'full' ? 'Map' : 'List'}
      </button>
    </div>
  );

  const toolbar = selected ? null : (
    <div className="border-b border-brand-dark/10 pb-3">
      <div
        className="flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-wrap lg:overflow-visible"
        role="group"
        aria-label="Filter trails"
      >
        <button
          type="button"
          onClick={locate}
          aria-pressed={Boolean(userLocation)}
          className={`${chip} ${userLocation ? 'bg-brand-dark text-white ring-brand-dark' : 'bg-white text-brand-dark ring-brand-dark/20'}`}
        >
          <i className={`fas ${locating === 'busy' ? 'fa-spinner fa-spin' : 'fa-location-arrow'} mr-1.5`} aria-hidden="true" />
          Near me
        </button>
        {FILTER_GROUPS.map(group => (
          <div key={group.label} className="flex flex-none gap-2" role="group" aria-label={group.label}>
            <span className="w-px flex-none self-stretch bg-brand-dark/15 lg:hidden" aria-hidden="true" />
            {group.options.map(option => {
              const on = filters.includes(option.value);
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleFilter(option.value)}
                  className={`${chip} ${on ? 'bg-brand-light text-white ring-brand-light' : 'bg-white text-ink ring-brand-dark/15 hover:ring-brand-dark/40'}`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      {(filters.length > 0 || locating === 'failed') && (
        <div className="mt-2 flex items-center gap-3 px-4 text-sm">
          {locating === 'failed' && (
            <span className="text-red-700">Couldn&apos;t get your location. Check location access for this site.</span>
          )}
          {filters.length > 0 && (
            <button type="button" onClick={() => setFilters([])} className="font-medium text-brand-dark underline">
              Clear filters
            </button>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="relative h-[calc(100dvh_-_var(--header-h))] overflow-hidden lg:grid lg:grid-cols-[420px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]">
      <div ref={sheetAreaRef} className="absolute inset-0 lg:relative lg:order-2">
        <ExploreMap
          apiKey={apiKey}
          trails={trails}
          visibleIds={visibleIds}
          pins={pins}
          selected={selected}
          trailLines={framing}
          insets={insets}
          userLocation={userLocation}
          showStations={mapButtons}
          showPaths={showPaths}
          onSelect={select}
          onTrailLines={setTrailLines}
          onRoutes={(byTrail, bounds) => setRoutes({ byTrail, bounds })}
        />
        <details className={`group absolute left-3 top-3 max-w-[calc(100%-10.5rem)] ${mapButtons ? '' : 'hidden'}`}>
          <summary className="inline-flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-brand-dark shadow-md ring-1 ring-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-dark [&::-webkit-details-marker]:hidden">
            <i className="fas fa-layer-group" aria-hidden="true" />
            Map key
          </summary>
          <MapKey
            pins={!selected}
            trail={!missingLine}
            nearby={Boolean(selected) && !missingLine}
            links={Boolean(selected) && !missingLine}
            paths={showPaths && (!selected || missingLine)}
            className="mt-2 space-y-1.5 rounded-2xl bg-white p-3 shadow-md ring-1 ring-black/5"
          />
        </details>
        {/* An open trail already shows the paths around it. */}
        <div className={`absolute right-3 top-3 ${mapButtons && (!selected || missingLine) ? '' : 'hidden'}`}>
          <button
            type="button"
            onClick={() => setShowPaths(v => !v)}
            aria-pressed={showPaths}
            className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold shadow-md ring-1 ring-black/5 ${
              showPaths ? 'bg-brand-dark text-white' : 'bg-white text-brand-dark'
            }`}
          >
            <i className="fas fa-project-diagram" aria-hidden="true" />
            Park paths
          </button>
        </div>
      </div>

      <BottomSheet
        snap={snap}
        onSnap={setSnap}
        stops={stops}
        header={header}
        toolbar={toolbar}
        footer={selected && <TrailDirections trail={selected} route={selectedRoute} arrived={arrived} />}
        contentKey={selected ? `trail-${selected.id}` : 'list'}
        label={selected ? selected.name : 'Trails'}
      >
        {selected ? (
          <TrailPreview trail={selected} away={away(selected.id)} route={selectedRoute} missingLine={missingLine} onBack={clearSelection} />
        ) : (
          <>
            {ordered.length > 0 ? (
              <ul className="space-y-1 px-2 py-2">
                {ordered.map(trail => (
                  <TrailListItem key={trail.id} trail={trail} away={away(trail.id)} onSelect={select} />
                ))}
              </ul>
            ) : (
              <div className="px-6 py-10 text-center">
                <p className="font-medium text-ink">No trails match those filters.</p>
                <button
                  type="button"
                  onClick={() => setFilters([])}
                  className="mt-3 rounded-full bg-brand-dark px-4 py-2 text-sm font-semibold text-white"
                >
                  Clear filters
                </button>
              </div>
            )}
            <p className="px-4 pb-6 pt-2 text-[11px] leading-snug text-gray-500">
              Map lines contain information from {openDataCredit()} from data.gov.sg under the
              terms of the{' '}
              <a href="https://data.gov.sg/open-data-licence" className="underline">
                Singapore Open Data Licence
              </a>
              . Paths in some small parks are{' '}
              <a href={OSM_CREDIT.url} className="underline">
                {OSM_CREDIT.text}
              </a>
              , under the Open Database Licence. Paths shown are approximate.
            </p>
          </>
        )}
      </BottomSheet>
    </div>
  );
}
