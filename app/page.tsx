import Link from 'next/link';
import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import { trailMetadata } from '@/lib/trailMetadata';
import { countTrailFacts, pickFamilyTrails, type TrailFacts } from '@/lib/familyTrails';
import type { Trail } from '@/types/trail';
import JsonLd from '@/components/JsonLd';
import { SITE_DESCRIPTION } from '@/lib/site';
import { websiteJsonLd } from '@/lib/structuredData';
import FamilyTrailCard from '@/components/FamilyTrailCard';
import LineIcon, { type IconName } from '@/components/LineIcon';
import FirstVisitIntro from '@/components/home/FirstVisitIntro';
import HeroPhoto from '@/components/home/HeroPhoto';
import PhotoCredit from '@/components/PhotoCredit';
import { HERO_PHOTO } from '@/lib/heroPhoto';
import NewsBanner from '@/components/home/NewsBanner';
import { openDataCredit } from '@/lib/openDataSources';
import { homeBanner } from '@/lib/releaseNotes';
import './home.css';

export const metadata: Metadata = {
  title: { absolute: 'Hikelah! Easy Singapore trails for families' },
  description: SITE_DESCRIPTION,
  alternates: { canonical: '/' },
};

// Rebuild the page at most once an hour; the trail list and the banner change rarely.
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

function answers(f: TrailFacts): { q: string; a: string; icon: IconName }[] {
  const of = (n: number) => (n === f.total ? `All ${f.total}` : `${n} of ${f.total}`);
  return [
    {
      icon: 'toilet',
      q: 'Will there be a toilet?',
      a: `${of(f.withToilets)} trails have toilets along the way. Each trail page says so before you go.`,
    },
    {
      icon: 'wheelchair',
      q: 'Is it wheelchair accessible?',
      a: `${of(f.stepFree)} trails are marked wheelchair accessible. Look for the tag on each trail page.`,
    },
    {
      icon: 'train',
      q: 'How do I get there?',
      a: `${of(f.withStation)} trails tell you where to start and which station to take, so you can leave the car at home.`,
    },
    {
      icon: 'barrier',
      q: 'Is it open right now?',
      a:
        f.withClosures > 0
          ? `We flag closures we know about. Right now ${f.withClosures} ${f.withClosures === 1 ? 'trail has' : 'trails have'} a section closed.`
          : 'We flag closures we know about, and none are listed right now.',
    },
  ];
}

const sectionTitle = 'font-display text-[clamp(34px,3.4vw,48px)] font-semibold leading-[1.08] tracking-[-0.015em]';
const pill =
  'inline-flex min-h-[54px] w-full items-center justify-center rounded-full px-[30px] font-semibold focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-sun min-[861px]:w-auto';
const pillYellow = `${pill} bg-sun text-brand-deep hover:bg-sun-light`;
const pillLine = `${pill} border border-brand-bg text-brand-bg hover:bg-brand-dark`;

export default async function HomePage() {
  const trails = await loadTrails();
  const featured = pickFamilyTrails(trails, trailMetadata);
  const facts = countTrailFacts(trails);
  const news = homeBanner(new Date());

  return (
    <div className={`text-[17px] leading-[1.6] text-ink ${news ? 'home-news' : ''}`}>
      <FirstVisitIntro />
      {news && <NewsBanner text={news} />}

      <section className="relative flex flex-col justify-center overflow-clip rounded-b-[32px] bg-brand-deep text-brand-bg min-[861px]:min-h-[max(640px,30vw)]">
        <div className="relative z-[1] px-5 pb-2 pt-10 min-[861px]:max-w-[calc(620px_+_max(0px,_(100%_-_1240px)_/_2))] min-[861px]:py-16 min-[861px]:pl-[calc(20px_+_max(0px,_(100%_-_1240px)_/_2))] min-[861px]:pr-0">
          <h1 className="text-balance font-display text-[clamp(50px,6.1vw,88px)] font-semibold leading-none tracking-[-0.02em] min-[861px]:max-w-[min(42vw,560px)]">
            Walk more of Singapore.
          </h1>
          <p className="mt-[22px] max-w-[430px] text-balance text-[19px] text-[#EDEBD9]">
            {facts.total > 0 ? `${facts.total} trails` : 'Trails'} across the island, with the toilets, shelters and
            right MRT station marked before you set off.
          </p>
          <div className="mt-[34px] flex flex-wrap gap-3">
            <Link href="/explore" className={pillYellow}>Explore trails</Link>
            <Link href={featured.length > 0 ? '#basic' : '/explore?f=level-basic'} className={pillLine}>
              See Basic walks
            </Link>
          </div>
        </div>
        <HeroPhoto />
      </section>
      <PhotoCredit
        credit={HERO_PHOTO.credit}
        changes="cropped, with a trail drawn on it"
        className="mx-auto max-w-[1240px] px-5 pt-3 min-[861px]:text-right"
      />

      {featured.length > 0 && (
        <section id="basic" aria-labelledby="basic-title" className="mx-auto max-w-[1240px] px-5 pt-[104px]">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <div>
              <h2 id="basic-title" className={`${sectionTitle} text-brand-deep`}>Basic walks to start with</h2>
              <p className="mt-2">Short, easy and open, with toilets on the way.</p>
            </div>
            <Link href="/explore" className="py-2.5 font-semibold text-brand-dark underline underline-offset-[6px] hover:text-brand-deep">
              See all {facts.total} trails
            </Link>
          </div>
          <ul className="home-trio mt-9">
            {featured.map(trail => (
              <li key={trail.id}>
                <FamilyTrailCard trail={trail} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {facts.total > 0 && (
        <section
          aria-labelledby="before-you-go"
          className="mx-auto flex max-w-[1240px] flex-wrap gap-x-16 gap-y-10 px-5 pb-[120px] pt-28"
        >
          <h2 id="before-you-go" className={`${sectionTitle} flex-[1_1_240px] text-brand-deep`}>Before you go</h2>
          <dl className="grid min-w-0 flex-[3_1_560px] grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-x-14 gap-y-11">
            {answers(facts).map(({ q, a, icon }) => (
              <div key={q} className="flex gap-5">
                <LineIcon name={icon} size={34} strokeWidth={1.4} className="home-icon text-brand-mid" />
                <div>
                  <dt className="font-display text-[23px] font-semibold leading-[30px] text-brand-deep">{q}</dt>
                  <dd className="mt-1.5">{a}</dd>
                </div>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section aria-labelledby="further" className={`px-3 ${facts.total > 0 ? '' : 'pt-[104px]'}`}>
        <div className="home-band mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-14 gap-y-10 rounded-[32px] bg-brand-deep px-[clamp(24px,5vw,72px)] py-[clamp(40px,5vw,72px)] text-brand-bg">
          <div className="flex-[1_1_300px]">
            <h2 id="further" className={sectionTitle}>Want to go further?</h2>
            <p className="mt-4 max-w-[400px] text-[#EDEBD9]">
              See trails, park paths and park connectors from across the island on one map, or browse the pages we check
              before a walk.
            </p>
            <div className="mt-[30px] flex flex-wrap gap-3">
              <Link href="/explore" className={pillYellow}>Open the trail map</Link>
              <Link href="/useful-links" className={pillLine}>Browse useful links</Link>
            </div>
          </div>
          <figure className="min-w-0 flex-[2_1_min(100%,560px)]">
            {/* eslint-disable-next-line @next/next/no-img-element -- a small SVG, nothing for next/image to shrink */}
            <img
              src="/api/paths/picture"
              alt="Park paths in green and park connector loops in yellow, fine lines that trace the shape of Singapore"
              width={1200}
              height={723}
              loading="lazy"
              className="home-net h-auto w-full"
            />
            <figcaption className="mt-3.5 text-[13px] leading-[19px] text-[#CDD3B4]">
              Map lines contain information from {openDataCredit()} from data.gov.sg under the terms of the{' '}
              <a href="https://data.gov.sg/open-data-licence" className="underline">Singapore Open Data Licence</a>.
            </figcaption>
          </figure>
        </div>
      </section>
      <JsonLd data={websiteJsonLd()} />
    </div>
  );
}
