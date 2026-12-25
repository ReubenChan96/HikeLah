// Pure helpers for the data.gov.sg weather widget, kept out of the component
// so they can be tested without a browser.

const FORECAST_ICONS: [string, string][] = [
  // Longer phrases first, so "heavy thundery showers" doesn't match "showers".
  ['heavy thundery showers', 'fas fa-bolt'],
  ['thundery showers', 'fas fa-bolt'],
  ['heavy showers', 'fas fa-cloud-showers-heavy'],
  ['light showers', 'fas fa-cloud-rain'],
  ['showers', 'fas fa-cloud-showers-heavy'],
  ['heavy rain', 'fas fa-cloud-showers-heavy'],
  ['moderate rain', 'fas fa-cloud-rain'],
  ['light rain', 'fas fa-cloud-rain'],
  ['partly cloudy', 'fas fa-cloud-sun'],
  ['cloudy', 'fas fa-cloud'],
  ['overcast', 'fas fa-cloud'],
  ['hazy', 'fas fa-smog'],
  ['windy', 'fas fa-wind'],
  ['fair', 'fas fa-sun'],
  ['sunny', 'fas fa-sun'],
];

export const DEFAULT_WEATHER_ICON = 'fas fa-cloud-sun';

export function weatherIcon(forecast: string): string {
  const lower = forecast.toLowerCase();
  return FORECAST_ICONS.find(([phrase]) => lower.includes(phrase))?.[1] ?? DEFAULT_WEATHER_ICON;
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export interface NowcastArea {
  name: string;
  label_location: { latitude: number; longitude: number };
}

export function nearestArea(lat: number, lng: number, areas: NowcastArea[]): string | null {
  let best: string | null = null;
  let bestDistance = Infinity;
  for (const area of areas) {
    const d = haversineKm(lat, lng, area.label_location.latitude, area.label_location.longitude);
    if (d < bestDistance) {
      bestDistance = d;
      best = area.name;
    }
  }
  return best;
}

export function formatPeriod(start: string, end: string): string {
  const fmt = (t: Date) =>
    t.toLocaleTimeString('en-SG', { hour: 'numeric', hour12: true, timeZone: 'Asia/Singapore' });
  return `${fmt(new Date(start))} – ${fmt(new Date(end))}`;
}
