'use client';

import { useGoogleMap } from '@/lib/useGoogleMap';
import { MAP_STYLES } from '@/lib/mapStyle';
import { trailLineColour } from '@/lib/trailLines';

const SINGAPORE_CENTRE = { lat: 1.291806, lng: 103.8495 };
const TRACKS_URL = '/data/merged-NParks-tracks.geojson';

const FEATURED_POINTS = [
  { lat: 1.409472, lng: 103.921667, info: 'Coney Island Nature Trail' },
  { lat: 1.350833, lng: 103.764722, info: 'Bukit Batok Nature Trail' },
];

function textOrDefault(value: unknown, fallback: string): string {
  return typeof value === 'string' && value ? value : fallback;
}

function trackInfo(park: string, type: string): HTMLElement {
  const div = document.createElement('div');
  const heading = document.createElement('h5');
  heading.textContent = park;
  const body = document.createElement('p');
  body.textContent = `Trail Type: ${type}`;
  div.append(heading, body);
  return div;
}

function locationButton(): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'See Current Location';
  button.style.cssText = [
    'background-color:#3D550C', 'border:0', 'border-radius:15px',
    'box-shadow:0 1px 4px -1px rgba(0,0,0,0.3)', 'margin:10px',
    'padding:0 0.5em', 'font:400 18px Inter,Arial,sans-serif',
    'color:white', 'height:40px', 'cursor:pointer',
  ].join(';');
  return button;
}

function initMap(maps: typeof google.maps, container: HTMLDivElement) {
  const map = new maps.Map(container, {
    center: SINGAPORE_CENTRE,
    zoom: 11,
    mapTypeId: maps.MapTypeId.TERRAIN,
    styles: MAP_STYLES,
    streetViewControl: true,
  });
  const infoWindow = new maps.InfoWindow();

  function showMessage(message: string, position: google.maps.LatLngLiteral | google.maps.LatLng | null | undefined) {
    infoWindow.setContent(message);
    infoWindow.setPosition(position);
    infoWindow.open(map);
  }

  // NParks tracks, coloured by track type
  map.data.loadGeoJson(TRACKS_URL);
  map.data.setStyle(feature => ({
    strokeWeight: 2,
    strokeColor: trailLineColour(textOrDefault(feature.getProperty('type'), '')),
  }));
  map.data.addListener('mouseover', (event: google.maps.Data.MouseEvent) => {
    map.data.overrideStyle(event.feature, { strokeColor: 'orange', strokeWeight: 8 });
  });
  map.data.addListener('mouseout', () => map.data.revertStyle());
  map.data.addListener('click', (event: google.maps.Data.MouseEvent) => {
    const park = textOrDefault(event.feature.getProperty('park'), '');
    const type = textOrDefault(event.feature.getProperty('type'), 'Unknown');
    infoWindow.setContent(trackInfo(park, type));
    infoWindow.setPosition(event.latLng);
    infoWindow.open(map);
  });

  // "See Current Location" control
  const button = locationButton();
  map.controls[maps.ControlPosition.TOP_CENTER].push(button);
  button.addEventListener('click', () => {
    if (!navigator.geolocation) {
      showMessage("Error: Your browser doesn't support geolocation.", map.getCenter());
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => {
        const position = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        showMessage('You are here :)', position);
        map.setCenter(position);
      },
      () => showMessage('Error: The Geolocation service failed.', map.getCenter()),
    );
  });

  for (const point of FEATURED_POINTS) {
    const marker = new maps.Marker({ position: point, map, title: point.info });
    const pointInfo = new maps.InfoWindow({ content: point.info });
    marker.addListener('click', () => pointInfo.open(map, marker));
  }

  new maps.TransitLayer().setMap(map);
}

export default function InteractiveMap({ apiKey }: { apiKey: string }) {
  const mapRef = useGoogleMap(apiKey, initMap, []);
  return <div ref={mapRef} className="w-full h-[70vh] min-h-[400px]" />;
}
