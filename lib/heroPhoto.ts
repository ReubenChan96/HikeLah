import type { PhotoCredit } from '@/types/trail';

// The home page photo, from Wikimedia Commons like the trail photos
// (docs/photos.md). components/home/HeroPhoto.tsx draws a trail over it.
export const HERO_PHOTO: { src: string; alt: string; credit: PhotoCredit } = {
  src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f6/Southern_Ridges_Chuttersnap_1.jpg/1920px-Southern_Ridges_Chuttersnap_1.jpg',
  alt: 'The Forest Walk at the Southern Ridges from above, a raised walkway looping between the treetops',
  credit: {
    author: 'Chuttersnap',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Southern_Ridges_Chuttersnap_1.jpg',
    taken: '2019-10',
  },
};
