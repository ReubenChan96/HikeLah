'use client';

import { useEffect, useRef } from 'react';
import { loadGoogleMaps } from '@/lib/gmaps';

// Mounts a Google Map into the returned ref once the Maps script is ready.
// `init` runs once per mount with the loaded `google.maps` namespace and the
// map's container element. Change `deps` to rebuild the map.
export function useGoogleMap(
  apiKey: string,
  init: (maps: typeof google.maps, container: HTMLDivElement) => void,
  deps: unknown[],
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const initRef = useRef(init);
  initRef.current = init;

  useEffect(() => {
    if (!apiKey) return;
    let cancelled = false;
    loadGoogleMaps(apiKey)
      .then(maps => {
        if (!cancelled && containerRef.current) initRef.current(maps, containerRef.current);
      })
      .catch(err => console.error(err));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey, ...deps]);

  return containerRef;
}
