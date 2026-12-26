import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import { trailMetadata } from '@/lib/trailMetadata';
import { buildExploreTrail } from '@/lib/explore';
import { knownFilters } from '@/lib/filters';
import ExploreView from '@/components/explore/ExploreView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Explore trails',
  description: 'Find a Singapore trail on the map, then open directions in Google Maps.',
  // ?trail= and ?f= are views of the same page
  alternates: { canonical: '/explore' },
};

type Props = { searchParams: Promise<{ trail?: string; f?: string }> };

export default async function ExplorePage({ searchParams }: Props) {
  const { trail, f } = await searchParams;
  const dbTrails = await prisma.trail.findMany({ orderBy: { id: 'asc' } });
  const trails = dbTrails.map(t => buildExploreTrail(t, trailMetadata[t.name]));

  const requestedId = Number(trail);
  const initialTrailId = trails.some(t => t.id === requestedId) ? requestedId : null;

  return (
    <>
      <h1 className="sr-only">Explore Singapore trails</h1>
      <ExploreView
        trails={trails}
        apiKey={process.env.GOOGLE_MAPS_API_KEY ?? ''}
        initialTrailId={initialTrailId}
        initialFilters={knownFilters((f ?? '').split(',').filter(Boolean))}
      />
      {/* Some phone browsers float their buttons over the page below 100dvh. This keeps the site footer out from under them. */}
      <div className="h-24 lg:hidden" aria-hidden="true" />
    </>
  );
}
