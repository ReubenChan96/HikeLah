import { describe, expect, it } from 'vitest';
import { jsonLdScript, trailJsonLd, websiteJsonLd } from '@/lib/structuredData';
import { absoluteUrl, summarise } from '@/lib/site';

const trail = {
  id: 7,
  name: 'Southern Ridges',
  description: 'A 10 km walk along the ridges.',
  lengthKm: 10,
  difficulty: 'Intermediate',
  wheelchairAccess: false,
  toilets: true,
  shelters: true,
  dogFriendly: false,
};

describe('trailJsonLd', () => {
  it('describes a trail as a free tourist attraction with its location', () => {
    const json = trailJsonLd(trail, { lat: 1.28, lng: 103.8 }, '/assets/img/southern-ridges.webp');
    expect(json['@type']).toBe('TouristAttraction');
    expect(json.url).toBe(absoluteUrl('/trails/7'));
    expect(json.image).toBe(absoluteUrl('/assets/img/southern-ridges.webp'));
    expect(json.geo).toEqual({ '@type': 'GeoCoordinates', latitude: 1.28, longitude: 103.8 });
    expect(json.isAccessibleForFree).toBe(true);
    expect(json.disambiguatingDescription).toBe('10 km, Intermediate level');
  });

  it('gives search engines a yes or a no, and leaves out what nobody has checked', () => {
    const names = (json: ReturnType<typeof trailJsonLd>) =>
      (json.amenityFeature as { name: string; value: boolean }[] | undefined)?.map(a => [a.name, a.value]);
    expect(names(trailJsonLd({ ...trail, wheelchairAccess: null }, null, null))).toEqual([
      ['Toilets', true],
      ['Shelters', true],
      ['Dogs allowed', false],
    ]);
    const unchecked = { toilets: null, shelters: null, wheelchairAccess: null, dogFriendly: null };
    expect(names(trailJsonLd({ ...trail, ...unchecked }, null, null))).toBeUndefined();
  });

  it('leaves out what we do not know', () => {
    // A trail with no traced route, so no length from the map either.
    const json = trailJsonLd({ ...trail, name: 'Unmapped Trail', description: null, lengthKm: null, difficulty: null }, null, null);
    expect(json).not.toHaveProperty('geo');
    expect(json).not.toHaveProperty('image');
    expect(json).not.toHaveProperty('description');
    expect(json).not.toHaveProperty('disambiguatingDescription');
  });
});

describe('jsonLdScript', () => {
  it('cannot be broken out of with a closing script tag', () => {
    const out = jsonLdScript({ name: '</script><script>alert(1)</script>' });
    expect(out).not.toContain('</script>');
    expect(JSON.parse(out).name).toBe('</script><script>alert(1)</script>');
  });

  it('keeps the website description', () => {
    expect(JSON.parse(jsonLdScript(websiteJsonLd()))['@type']).toBe('WebSite');
  });
});

describe('summarise', () => {
  it('keeps short text as it is', () => {
    expect(summarise('  A short   walk. ')).toBe('A short walk.');
  });

  it('cuts long text at a word and adds an ellipsis', () => {
    const out = summarise('word '.repeat(60), 30)!;
    expect(out.length).toBeLessThanOrEqual(30);
    expect(out.endsWith('word…')).toBe(true);
  });

  it('returns undefined for empty text', () => {
    expect(summarise(null)).toBeUndefined();
    expect(summarise('   ')).toBeUndefined();
  });
});
