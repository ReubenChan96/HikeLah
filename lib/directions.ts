import type { LatLng } from '@/lib/geo';

// Hand-off to Google Maps. These are Maps URLs
// (https://developers.google.com/maps/documentation/urls/get-started):
// plain links with no API key and no cost. On a phone they open the Google
// Maps app if it's installed, otherwise maps.google.com.

/**
 * Directions from wherever the phone is to a point, or to a place by name.
 * Unless they're walking, Google offers the ways that suit the trip (MRT, bus,
 * car), which is what someone deciding how to get there wants.
 */
export function directionsUrl(to: LatLng | string, walking = false): string {
  const params = new URLSearchParams({
    api: '1',
    destination: typeof to === 'string' ? to : `${to.lat},${to.lng}`,
  });
  if (walking) params.set('travelmode', 'walking');
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
