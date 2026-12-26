'use client';

import { useGoogleMap } from '@/lib/useGoogleMap';
import { MAP_STYLES } from '@/lib/mapStyle';
import { SUGGESTED_LINK, suggestedLinkStyle } from '@/lib/trailLines';
import type { LatLng } from '@/lib/geo';

/** A numbered pin on the map, matching the "Nearby attractions" list. */
export interface MapPlace {
  name: string;
  lat: number;
  lng: number;
}

/** An MRT exit and where it meets the trail, drawn as a dotted HikeLah line. */
export interface MapMrtLink {
  label: string;
  exit: LatLng;
  join: LatLng;
}

interface TrailMapProps {
  lat: number;
  lng: number;
  trailName: string;
  apiKey: string;
  places?: MapPlace[];
  mrt?: MapMrtLink[];
}

// Purple, so attractions don't read as trail pins or track lines.
const PLACE_COLOUR = '#7B4BB7';

export default function TrailMap({ lat, lng, trailName, apiKey, places = [], mrt = [] }: TrailMapProps) {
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
      });
      new maps.Marker({ position, map, title: trailName });

      if (places.length === 0 && mrt.length === 0) return;
      const bounds = new maps.LatLngBounds(position);
      for (const link of mrt) {
        bounds.extend(link.exit);
        new maps.Polyline({ ...suggestedLinkStyle(), path: [link.exit, link.join], map });
        // Where the walk meets the trail: a small ring, since this map shows the trail as a pin only.
        new maps.Marker({
          position: link.join,
          map,
          title: `Join the trail here (from ${link.label})`,
          icon: {
            path: maps.SymbolPath.CIRCLE,
            scale: 5,
            fillColor: '#ffffff',
            fillOpacity: 1,
            strokeColor: SUGGESTED_LINK.colour,
            strokeWeight: 3,
          },
        });
        new maps.Marker({
          position: link.exit,
          map,
          title: link.label,
          label: { text: 'M', color: '#ffffff', fontSize: '11px', fontWeight: '700' },
          icon: {
            path: maps.SymbolPath.CIRCLE,
            scale: 10,
            fillColor: SUGGESTED_LINK.colour,
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 2,
          },
        });
      }
      places.forEach((place, i) => {
        const at = { lat: place.lat, lng: place.lng };
        bounds.extend(at);
        new maps.Marker({
          position: at,
          map,
          title: `${i + 1}. ${place.name}`,
          label: { text: String(i + 1), color: '#ffffff', fontSize: '12px', fontWeight: '700' },
          icon: {
            path: maps.SymbolPath.CIRCLE,
            scale: 11,
            fillColor: PLACE_COLOUR,
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 2,
          },
        });
      });
      map.fitBounds(bounds, 40);
      // Don't zoom in past street level when everything is close together.
      maps.event.addListenerOnce(map, 'idle', () => {
        if ((map.getZoom() ?? 15) > 16) map.setZoom(16);
      });
    },
    [lat, lng, trailName, places.map(p => `${p.lat},${p.lng}`).join('|'), mrt.map(m => `${m.exit.lat},${m.exit.lng}`).join('|')],
  );

  return (
    <div>
      <div ref={mapRef} className="w-full h-[300px] lg:h-[360px] rounded-xl overflow-hidden" />
      {mrt.length > 0 && (
        <p className="mt-2 flex items-center gap-2 text-xs text-gray-600">
          <svg width="28" height="6" aria-hidden="true">
            <line x1="1" y1="3" x2="27" y2="3" stroke={SUGGESTED_LINK.colour} strokeWidth="3" strokeDasharray="3 4" strokeLinecap="round" />
          </svg>
          {SUGGESTED_LINK.label}: MRT exit (M) to where you join the trail (ring), not a mapped path
        </p>
      )}
    </div>
  );
}
