import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { NATURE_NOTES } from '@/lib/natureNotes';
import { SPOT_PHOTOS } from '@/lib/spotPhotos';

const names = new Set(Object.values(NATURE_NOTES).flatMap(note => note.spots.map(s => s.name)));

describe('photos of animals and plants', () => {
  it('cover every name in the nature notes, and nothing else', () => {
    expect(Object.keys(SPOT_PHOTOS).sort()).toEqual([...names].sort());
  });

  it.each(Object.entries(SPOT_PHOTOS))('%s has a description, a full credit and a matching address', (_, photo) => {
    expect(photo.alt.length).toBeGreaterThan(20);
    expect(photo.credit.author).toBeTruthy();
    expect(photo.credit.license).toMatch(/^CC(0| BY(-SA)? \d\.\d)$/);
    expect(photo.credit.licenseUrl).toMatch(/^https:\/\/creativecommons\.org\//);

    // Commons files a photo under the first digits of its name's MD5, so a typo in either shows here.
    const file = decodeURIComponent(photo.credit.sourceUrl.replace('https://commons.wikimedia.org/wiki/File:', ''));
    const hash = createHash('md5').update(file).digest('hex');
    const [, folder, inPath, size] =
      decodeURIComponent(photo.src).match(
        /^https:\/\/thumb\.wikimedia\.org\/wikipedia\/commons\/thumb\/(\w\/\w\w)\/([^/]+)\/(500|960)px-[^/]+$/,
      ) ?? [];
    expect(folder).toBe(`${hash[0]}/${hash.slice(0, 2)}`);
    expect(inPath).toBe(file);
    expect(decodeURIComponent(photo.src).endsWith(`${size}px-${file}`)).toBe(true);
  });
});
