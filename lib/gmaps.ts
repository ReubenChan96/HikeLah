// Loads the Google Maps script once per page, however many maps mount.
// React Strict Mode runs effects twice in development, and the map page and
// trail page can both mount maps, so the loader is a module-level singleton.
// Don't load Maps with next/script inside client components: it causes
// hydration issues.
export const GMAPS_CALLBACK = '__hikelahMapsReady__';

type MapsWindow = Window & {
  google?: typeof google;
  [GMAPS_CALLBACK]?: () => void;
};

const mapsWindow = () => window as MapsWindow;

let loader: Promise<typeof google.maps> | null = null;

// Builds the Maps API script URL with the recommended loading=async flag.
export function buildScriptSrc(apiKey: string): string {
  const params = new URLSearchParams({ key: apiKey, loading: 'async', callback: GMAPS_CALLBACK });
  return `https://maps.googleapis.com/maps/api/js?${params.toString()}`;
}

export function loadGoogleMaps(apiKey: string): Promise<typeof google.maps> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Maps can only load in the browser'));
  }
  const loaded = mapsWindow().google?.maps;
  if (loaded) return Promise.resolve(loaded);
  if (loader) return loader;

  loader = new Promise((resolve, reject) => {
    mapsWindow()[GMAPS_CALLBACK] = () => {
      const maps = mapsWindow().google?.maps;
      if (maps) resolve(maps);
      else reject(new Error('Google Maps loaded without the maps namespace'));
    };
    const script = document.createElement('script');
    script.src = buildScriptSrc(apiKey);
    script.async = true;
    script.onerror = () => {
      loader = null; // allow a retry on the next mount
      reject(new Error('Google Maps failed to load'));
    };
    document.head.appendChild(script);
  });
  return loader;
}
