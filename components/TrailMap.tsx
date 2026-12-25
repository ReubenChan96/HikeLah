'use client';

import { useGoogleMap } from '@/lib/useGoogleMap';
import { MAP_STYLES } from '@/lib/mapStyle';

interface TrailMapProps {
  lat: number;
  lng: number;
  trailName: string;
  apiKey: string;
}

export default function TrailMap({ lat, lng, trailName, apiKey }: TrailMapProps) {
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
    },
    [lat, lng, trailName],
  );

  return <div ref={mapRef} className="w-full h-[300px] lg:h-[360px] rounded-xl overflow-hidden" />;
}
