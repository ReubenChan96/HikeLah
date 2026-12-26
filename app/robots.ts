import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/site';

// /robots.txt: let search engines read every page, but not the JSON APIs.

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
