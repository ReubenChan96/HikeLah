// The site's public address and name, for metadata, the sitemap, robots.txt and
// structured data. Set NEXT_PUBLIC_SITE_URL when the site moves to its own domain.

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://hikelah.vercel.app').replace(/\/$/, '');
export const SITE_NAME = 'Hikelah!';
/** Where "Email us" goes, in the footer and on Useful links. */
export const CONTACT_EMAIL = 'reubenc24@hotmail.com';
export const SITE_DESCRIPTION =
  'Find easy Singapore walks the whole family can finish, with toilets, shelters and the nearest MRT marked before you go.';

/** Absolute URL for a path on this site ("/trails/3" → "https://…/trails/3"). */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

/** First sentences of a text, cut at a word, for meta descriptions (Google shows about 155 characters). */
export function summarise(text: string | null | undefined, max = 155): string | undefined {
  const clean = text?.replace(/\s+/g, ' ').trim();
  if (!clean) return undefined;
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,.;:]$/, '')}…`;
}
