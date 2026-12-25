'use client';

import { useEffect, useRef } from 'react';
import { GMAPS_CALLBACK, gmaps, buildScriptSrc } from '@/lib/gmaps';
import { MAP_STYLES } from '@/lib/mapStyle';

interface TrailMapProps {
  lat: number;
  lng: number;
  trailName: string;
  apiKey: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type GoogleMaps = any;

declare global {
  interface Window {
    google?: { maps: GoogleMaps };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    [key: string]: any;
  }
}

export default function TrailMap({ lat, lng, trailName, apiKey }: TrailMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    function initMap() {
      if (cancelled || !mapRef.current || !window.google) return;
      const G = window.google.maps;
      const position = { lat, lng };
      const map = new G.Map(mapRef.current, {
        center: position,
        zoom: 15,
        styles: MAP_STYLES,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true,
      });
      new G.Marker({ position, map, title: trailName });
    }

    if (gmaps.state === 'loaded' || window.google?.maps) {
      initMap();
      return () => { cancelled = true; };
    }

    gmaps.pendingInits.push(initMap);

    if (gmaps.state === 'loading') {
      return () => {
        cancelled = true;
        const i = gmaps.pendingInits.indexOf(initMap);
        if (i > -1) gmaps.pendingInits.splice(i, 1);
      };
    }

    gmaps.state = 'loading';
    window[GMAPS_CALLBACK] = () => {
      gmaps.state = 'loaded';
      const cbs = gmaps.pendingInits.splice(0);
      cbs.forEach(cb => cb());
    };

    const script = document.createElement('script');
    script.src = buildScriptSrc(apiKey);
    script.async = true;
    script.defer = true;
    document.head.appendChild(script);

    return () => {
      cancelled = true;
      const i = gmaps.pendingInits.indexOf(initMap);
      if (i > -1) gmaps.pendingInits.splice(i, 1);
    };
  }, [lat, lng, trailName, apiKey]);

  return (
    <div
      ref={mapRef}
      className="w-full h-[300px] lg:h-[360px] rounded-xl overflow-hidden"
    />
  );
}
