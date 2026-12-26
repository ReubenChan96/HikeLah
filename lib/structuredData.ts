import type { Trail } from '@/types/trail';
import { LEVELS, levelOf } from '@/lib/levels';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, absoluteUrl } from '@/lib/site';

// schema.org JSON-LD, so search engines and AI answer engines can read what a
// page is about: the site itself on the home page, and each trail as a
// TouristAttraction with its location. Pure, so it's tested in tests/structuredData.test.ts.

type JsonLd = Record<string, unknown>;

export function websiteJsonLd(): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    inLanguage: 'en-SG',
  };
}

type TrailInput = Pick<
  Trail,
  'id' | 'name' | 'description' | 'lengthKm' | 'difficulty' | 'wheelchairAccess' | 'toilets' | 'shelters' | 'dogFriendly'
>;

export function trailJsonLd(
  trail: TrailInput,
  point: { lat: number; lng: number } | null,
  image: string | null,
): JsonLd {
  // Only what's there: a "no" in the database can also mean nobody has checked (lib/facilities.ts).
  const amenities = [
    trail.toilets && 'Toilets',
    trail.shelters && 'Shelters',
    trail.wheelchairAccess && 'Wheelchair accessible',
    trail.dogFriendly && 'Dogs allowed',
  ].filter((name): name is string => Boolean(name));
  const json: JsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TouristAttraction',
    name: trail.name,
    url: absoluteUrl(`/trails/${trail.id}`),
    isAccessibleForFree: true,
    publicAccess: true,
    touristType: 'Families',
    address: { '@type': 'PostalAddress', addressCountry: 'SG' },
  };
  if (amenities.length) {
    json.amenityFeature = amenities.map(name => ({ '@type': 'LocationFeatureSpecification', name, value: true }));
  }
  if (trail.description) json.description = trail.description;
  if (image) json.image = absoluteUrl(image);
  if (point) json.geo = { '@type': 'GeoCoordinates', latitude: point.lat, longitude: point.lng };
  const level = levelOf(trail.difficulty);
  const facts = [
    trail.lengthKm ? `${trail.lengthKm} km` : null,
    level ? `${LEVELS[level].label} level` : null,
  ].filter(Boolean);
  if (facts.length) json.disambiguatingDescription = facts.join(', ');
  return json;
}

/** The <script> body. Escapes "<" so text from the database can't close the script tag. */
export function jsonLdScript(json: JsonLd): string {
  return JSON.stringify(json).replace(/</g, '\\u003c');
}
