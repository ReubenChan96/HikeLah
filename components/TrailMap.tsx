'use client';

import { useState } from 'react';
import MapKey from '@/components/MapKey';
import NoLineNote from '@/components/NoLineNote';
import OsmCredit from '@/components/OsmCredit';
import { useGoogleMap } from '@/lib/useGoogleMap';
import type { RouteCollection } from '@/lib/buildRoutes';
import { stationLabel } from '@/lib/stations';
import { clearGround, MAP_STYLES } from '@/lib/mapStyle';
import { drawPaths } from '@/lib/pathLayer';
import { EDGE_COLOUR, PLACE_COLOUR, SUGGESTED_LINK, suggestedLinkStyle } from '@/lib/trailLines';
import { drawTrail, mapTag, sideAwayFrom, trailPin } from '@/lib/trailOverlay';
import { shapeBounds, trailShape, type TrailShape } from '@/lib/trailShape';
import type { TrailStart } from '@/lib/trailStarts';
import type { TrailTrackCollection } from '@/lib/trailTracks';

/** A numbered pin on the map, matching the "Nearby attractions" list. */
export interface MapPlace {
  name: string;
  lat: number;
  lng: number;
}

interface TrailMapProps {
  start: TrailStart;
  trailName: string;
  apiKey: string;
  places?: MapPlace[];
}

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url);
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

// The same two files the Explore map draws, so the browser usually has them already.
// 'missing' only when both files loaded and neither has this trail.
async function loadShape(trailName: string): Promise<TrailShape | 'missing' | null> {
  const [tracks, routes] = await Promise.all([
    fetchJson<TrailTrackCollection>('/api/trail-tracks'),
    fetchJson<RouteCollection>('/api/routes'),
  ]);
  return trailShape(trailName, tracks, routes) ?? (tracks && routes ? 'missing' : null);
}

export default function TrailMap({ start, trailName, apiKey, places = [] }: TrailMapProps) {
  const { exit, station } = start;
  const [loaded, setLoaded] = useState<TrailShape | 'missing' | null>(null);
  const shape = loaded === 'missing' ? null : loaded;
  const mapRef = useGoogleMap(
    apiKey,
    (maps, container) => {
      const position = start.at;
      const map = new maps.Map(container, {
        center: position,
        zoom: 15,
        styles: MAP_STYLES,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true,
        clickableIcons: false,
        // So the trail fills the map, not the nearest whole zoom level.
        isFractionalZoomEnabled: true,
      });
      const pin = new maps.Marker({ position, map, title: trailName, ...trailPin(maps, true), zIndex: 10 });

      const bounds = new maps.LatLngBounds(position);
      const fit = () => {
        // Wider at the sides, so a station's name tag isn't cut off.
        map.fitBounds(bounds, { top: 48, bottom: 48, left: 72, right: 72 });
        // Don't zoom in past street level when everything is close together.
        maps.event.addListenerOnce(map, 'idle', () => {
          if ((map.getZoom() ?? 15) > 16) map.setZoom(16);
        });
      };

      if (exit) {
        bounds.extend(exit);
        new maps.Polyline({ ...suggestedLinkStyle(), path: [exit, start.at], map });
        new maps.Marker({
          position: exit,
          map,
          title: `${stationLabel(station)}, ${exit.label}`,
          icon: {
            path: maps.SymbolPath.CIRCLE,
            scale: 6,
            fillColor: SUGGESTED_LINK.colour,
            fillOpacity: 1,
            strokeColor: EDGE_COLOUR,
            strokeWeight: 2,
          },
          zIndex: 14,
        });
      }
      places.forEach((place, i) => {
        const at = { lat: place.lat, lng: place.lng };
        bounds.extend(at);
        new maps.Marker({
          position: at,
          map,
          title: `${i + 1}. ${place.name}`,
          label: { text: String(i + 1), color: PLACE_COLOUR, fontSize: '12px', fontWeight: '700' },
          icon: {
            path: maps.SymbolPath.CIRCLE,
            scale: 11,
            fillColor: EDGE_COLOUR,
            fillOpacity: 1,
            strokeColor: PLACE_COLOUR,
            strokeWeight: 2,
          },
          zIndex: 20,
        });
      });

      if (places.length > 0 || exit) fit();

      loadShape(trailName).then(result => {
        setLoaded(result);
        const box = result && result !== 'missing' ? shapeBounds(result) : null;
        if (exit) mapTag(maps, map, exit, stationLabel(station), 'mrt', sideAwayFrom(exit, start.at));
        if (!result || result === 'missing') return;
        if (!box) return;
        clearGround(map);
        drawPaths(maps, map, 'nearby');
        // A route has its own start stop, so the pin would only sit on top of it.
        if (result.isRoute) pin.setMap(null);
        drawTrail(maps, map, result, exit);
        bounds.union(box);
        fit();
      });
    },
    [start, trailName, places.map(p => `${p.lat},${p.lng}`).join('|')],
  );

  return (
    <div>
      <div ref={mapRef} className="w-full h-[300px] lg:h-[360px] rounded-xl overflow-hidden" />
      {loaded === 'missing' && <NoLineNote className="mt-2 text-sm text-ink" />}
      {shape?.osm && <OsmCredit className="mt-2 text-xs text-ink/70" />}
      <MapKey
        trail={shape !== null}
        nearby={shape !== null}
        links={Boolean(exit) || (shape?.gaps.length ?? 0) > 0}
        exits={Boolean(exit)}
        places={places.length > 0}
        className="mt-2 flex flex-wrap gap-x-4 gap-y-1"
      />
    </div>
  );
}
