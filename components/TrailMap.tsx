'use client';

import { useGoogleMap } from '@/lib/useGoogleMap';
import { MAP_STYLES } from '@/lib/mapStyle';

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

// Purple, so attractions don't read as trail pins or track lines.
const PLACE_COLOUR = '#7B4BB7';

export default function TrailMap({ lat, lng, trailName, apiKey, places = [] }: TrailMapProps) {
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

      if (places.length === 0) return;
      const bounds = new maps.LatLngBounds(position);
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
    [lat, lng, trailName, places.map(p => `${p.lat},${p.lng}`).join('|')],
  );

  return <div ref={mapRef} className="w-full h-[300px] lg:h-[360px] rounded-xl overflow-hidden" />;
}
