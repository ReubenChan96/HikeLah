import type { Metadata } from 'next';
import Link from 'next/link';
import InteractiveMap from '@/components/InteractiveMap';
import { prisma } from '@/lib/prisma';
import { TRAIL_LINE_STYLES } from '@/lib/trailLines';
import { REGIONS, regionLabel } from '@/lib/regions';
import { openDataCredit } from '@/lib/openDataSources';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Trail Map — Hikelah!' };

export default async function MapPage() {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY ?? '';
  const trails = await prisma.trail.findMany({
    select: { id: true, name: true, north: true, south: true, east: true, west: true, central: true },
    orderBy: { name: 'asc' },
  });

  const byRegion = REGIONS.map(region => ({
    region: regionLabel(region),
    trails: trails.filter(t => t[region]),
  })).filter(g => g.trails.length > 0);

  return (
    <div className="container mx-auto px-4">
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-4 text-blue-800 text-sm">
        <strong>Map Tips:</strong> Click on any trail to see its name and type. Use &quot;See Current Location&quot; to find where you are. Hover over trails to highlight them.
      </div>

      {/* Trail line legend */}
      <div className="flex flex-wrap gap-4 mb-4 text-sm text-[#2D3748]" aria-label="Trail line colour legend">
        {TRAIL_LINE_STYLES.map(item => (
          <span key={item.label} className="flex items-center gap-2">
            <span
              className="inline-block w-6 h-1 rounded"
              style={{ background: item.colour }}
              aria-hidden="true"
            />
            {item.label}
          </span>
        ))}
      </div>

      <h1 className="text-4xl font-extrabold text-brand-dark mb-4">Our Parks, Our Trails</h1>
      <InteractiveMap apiKey={apiKey} />
      <p className="mt-2 text-xs text-gray-500">
        Contains information from {openDataCredit()} from data.gov.sg under the terms of the{' '}
        <a href="https://data.gov.sg/open-data-licence" className="underline">Singapore Open Data Licence</a>.
        Track locations are indicative.
      </p>

      {/* Text alternative for keyboard and screen reader users */}
      <section className="mt-8" aria-label="Text alternative: trail list by region">
        <h2 className="text-xl font-bold text-brand-dark mb-4">All Trails by Region</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {byRegion.map(group => (
            <div key={group.region} className="bg-white border border-gray-200 rounded-xl p-4">
              <h3 className="font-semibold text-brand-dark mb-2">{group.region}</h3>
              <ul className="space-y-1">
                {group.trails.map(trail => (
                  <li key={trail.id}>
                    <Link
                      href={`/trails/${trail.id}`}
                      className="text-sm text-[#2D3748] hover:text-brand-dark hover:underline"
                    >
                      {trail.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
