import type { MetadataRoute } from 'next';
import { prisma } from '@/lib/prisma';
import { absoluteUrl } from '@/lib/site';

// /sitemap.xml: the main pages plus one entry per open trail.
// Rebuilt at most hourly; if the database doesn't answer, it lists the main pages only.

export const revalidate = 3600;

const PAGES: { path: string; priority: number }[] = [
  { path: '/', priority: 1 },
  { path: '/explore', priority: 0.9 },
  { path: '/useful-links', priority: 0.6 },
  { path: '/about-me', priority: 0.4 },
  { path: '/whats-new', priority: 0.3 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = PAGES.map(({ path, priority }) => ({
    url: absoluteUrl(path),
    changeFrequency: 'weekly',
    priority,
  }));

  try {
    const trails = await prisma.trail.findMany({ where: { isActive: true }, select: { id: true }, orderBy: { id: 'asc' } });
    return [
      ...pages,
      ...trails.map(t => ({ url: absoluteUrl(`/trails/${t.id}`), changeFrequency: 'weekly' as const, priority: 0.8 })),
    ];
  } catch (error) {
    console.error('Sitemap could not load trails', error);
    return pages;
  }
}
