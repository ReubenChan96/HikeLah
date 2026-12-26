'use client';

import { useState } from 'react';
import MapKey from '@/components/MapKey';
import { useGoogleMap } from '@/lib/useGoogleMap';
import type { RouteCollection } from '@/lib/buildRoutes';
import { MAP_STYLES } from '@/lib/mapStyle';
import { EDGE_COLOUR, PLACE_COLOUR } from '@/lib/trailLines';
import { drawTrail, trailPinIcon } from '@/lib/trailOverlay';
import { shapeBounds, trailShape, type TrailShape } from '@/lib/trailShape';
import type { TrailTrackCollection } from '@/lib/trailTracks';

/** A numbered pin on the map, matching the "Nearby attractions" list. */
export interface MapPlace {
  name: string;
  lat: number;
  lng: number;
}

interface TrailMapProps {
  lat: number;
  lng: number;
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
async function loadShape(trailName: string): Promise<TrailShape | null> {
  const [tracks, routes] = await Promise.all([
    fetchJson<TrailTrackCollection>('/api/trail-tracks'),
    fetchJson<RouteCollection>('/api/routes'),
  ]);
  return trailShape(trailName, tracks, routes);
}

export default function TrailMap({ lat, lng, trailName, apiKey, places = [] }: TrailMapProps) {
  const [shape, setShape] = useState<TrailShape | null>(null);
  const mapRef = useGoogleMap(
    apiKey,
    (maps, container) => {
      const position = { lat, lng };
      const map = new maps.Map(container, {
        center: position,
        zoom: 15,
        styles: MAP_STYLES,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true,
        clickableIcons: false,
      });
      const pin = new maps.Marker({ position, map, title: trailName, icon: trailPinIcon(maps, 10), zIndex: 10 });

      const bounds = new maps.LatLngBounds();
      const fit = () => {
        map.fitBounds(bounds, 40);
        // Don't zoom in past street level when everything is close together.
        maps.event.addListenerOnce(map, 'idle', () => {
          if ((map.getZoom() ?? 15) > 16) map.setZoom(16);
        });
      };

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

      loadShape(trailName).then(loaded => {
        const box = loaded && shapeBounds(loaded);
        if (box) {
          drawTrail(maps, map, loaded);
          bounds.union(box);
          setShape(loaded);
        }
        // A linked route shows its own stops, so the pin would only repeat them.
        if (loaded?.isRoute) pin.setMap(null);
        else bounds.extend(position);
        if (box || places.length > 0) fit();
      });
    },
    [lat, lng, trailName, places.map(p => `${p.lat},${p.lng}`).join('|')],
  );

  return (
    <div>
      <div ref={mapRef} className="w-full h-[300px] lg:h-[360px] rounded-xl overflow-hidden" />
      {shape && (
        <MapKey links={shape.gaps.length > 0} places={places.length > 0} className="mt-2 flex flex-wrap gap-x-4 gap-y-1" />
      )}
    </div>
  );
}
