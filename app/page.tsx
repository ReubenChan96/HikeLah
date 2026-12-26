import Link from 'next/link';
import type { Metadata } from 'next';
import { Baloo_2 } from 'next/font/google';
import { prisma } from '@/lib/prisma';
import { trailMetadata } from '@/lib/trailMetadata';
import { countTrailFacts, pickFamilyTrails, type TrailFacts } from '@/lib/familyTrails';
import type { Trail } from '@/types/trail';
import TrailLineHero from '@/components/TrailLineHero';
import JsonLd from '@/components/JsonLd';
import { SITE_DESCRIPTION } from '@/lib/site';
import { websiteJsonLd } from '@/lib/structuredData';
import FamilyTrailCard from '@/components/FamilyTrailCard';

const display = Baloo_2({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-display' });

export const metadata: Metadata = {
  title: { absolute: 'Hikelah! Easy Singapore trails for families' },
  description: SITE_DESCRIPTION,
  alternates: { canonical: '/' },
};

// Rebuild the page at most once an hour; the trail list changes rarely.
export const revalidate = 3600;

async function loadTrails(): Promise<Trail[]> {
  try {
    return await prisma.trail.findMany({ orderBy: { id: 'asc' } });
  } catch (error) {
    // The home page should still load if the database is asleep; it just
    // leaves out the sections that need trail data.
    console.error('Home page could not load trails', error);
    return [];
  }
}

function answers(f: TrailFacts) {
  const of = (n: number) => (n === f.total ? `All ${f.total}` : `${n} of ${f.total}`);
  return [
    {
      q: 'Will there be a toilet?',
      a: `${of(f.withToilets)} trails have toilets along the way. Each trail page says so before you go.`,
    },
    {
      q: 'Can we bring the stroller?',
      a: `${f.stepFree} trails are marked wheelchair accessible. Start with those if you're pushing a stroller.`,
    },
    {
      q: 'How do we get there?',
      a: `${of(f.withMRT)} trails list the nearest MRT station, so you can leave the car at home.`,
    },
    {
      q: 'Is it open right now?',
      a:
        f.withClosures > 0
          ? `We flag closures we know about. Right now ${f.withClosures} ${f.withClosures === 1 ? 'trail has' : 'trails have'} a section closed.`
          : 'We flag closures we know about, and none are listed right now.',
    },
  ];
}

export default async function HomePage() {
  const trails = await loadTrails();
  const featured = pickFamilyTrails(trails, trailMetadata);
  const facts = countTrailFacts(trails);

  return (
    <div className={`${display.variable} text-ink`}>
      {/* Hero */}
      <section className="px-3 sm:px-4 pt-2">
        <div className="container mx-auto rounded-[2rem] bg-brand-deep text-brand-bg overflow-hidden">
          <div className="grid items-center gap-8 px-6 py-10 sm:px-10 md:grid-cols-2 md:py-16">
            <div>
              <h1 className="font-display text-[2.6rem] leading-[1.05] font-extrabold sm:text-6xl">
                Weekend walks the whole family can finish.
              </h1>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-brand-bg/85">
                Easy Singapore trails, with the toilets, shelters and nearest MRT marked before you set off.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/explore?f=difficulty-easy"
                  className="inline-flex min-h-12 items-center justify-center rounded-full bg-sun px-7 text-lg font-semibold text-brand-deep hover:bg-sun-light focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-brand-bg"
                >
                  Find a family trail
                </Link>
                <Link
                  href="/explore"
                  className="inline-flex min-h-12 items-center justify-center rounded-full border-2 border-brand-bg/60 px-7 text-lg font-semibold hover:bg-brand-bg/10 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sun"
                >
                  Open the trail map
                </Link>
              </div>
            </div>
            <TrailLineHero />
          </div>
        </div>
      </section>

      {/* Featured family trails */}
      {featured.length > 0 && (
        <section className="container mx-auto px-4 pt-14" aria-labelledby="little-legs">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="little-legs" className="font-display text-4xl font-bold text-brand-deep">
                Good for little legs
              </h2>
              <p className="mt-2 max-w-xl text-ink/80">Short, easy and open, with toilets on the way.</p>
            </div>
            <Link href="/explore" className="font-semibold text-brand-mid underline underline-offset-4 hover:text-brand-dark">
              See all {facts.total} trails
            </Link>
          </div>

          {/* Swipe on phones, a row of cards on wider screens */}
          <ul className="-mx-4 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
            {featured.map(trail => (
              <li key={trail.id} className="w-[80%] flex-none snap-start sm:w-[60%] md:w-auto">
                <FamilyTrailCard trail={trail} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* What parents ask */}
      {facts.total > 0 && (
        <section className="container mx-auto px-4 pt-12" aria-labelledby="before-you-go">
          <h2 id="before-you-go" className="font-display text-4xl font-bold text-brand-deep">
            Before you go
          </h2>
          <dl className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-2">
            {answers(facts).map(({ q, a }) => (
              <div key={q} className="border-l-4 border-sun pl-4">
                <dt className="font-display text-xl font-bold text-brand-dark">{q}</dt>
                <dd className="mt-1 leading-relaxed text-ink/85">{a}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* Map and links */}
      <section className="container mx-auto px-4 pt-14">
        <div className="flex flex-col gap-5 rounded-[2rem] bg-brand-pale px-6 py-8 sm:px-10 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-3xl font-bold text-brand-deep">Want to go further?</h2>
            <p className="mt-2 max-w-lg text-ink/85">
              See the whole NParks trail and park connector network on one map, or dig into guides from NParks and
              others.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/explore"
              className="inline-flex min-h-12 items-center justify-center rounded-full bg-brand-dark px-6 font-semibold text-white hover:bg-brand-mid focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sun"
            >
              Open the trail map
            </Link>
            <Link
              href="/useful-links"
              className="inline-flex min-h-12 items-center justify-center rounded-full border-2 border-brand-dark px-6 font-semibold text-brand-dark hover:bg-white focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sun"
            >
              Browse useful links
            </Link>
          </div>
        </div>
      </section>
      <JsonLd data={websiteJsonLd()} />
    </div>
  );
}
