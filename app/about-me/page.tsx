import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { OSM_CREDIT, datasetUpdatedMonth, openDataCredit } from '@/lib/openDataSources';
import CountingChoice from '@/components/CountingChoice';


export const metadata: Metadata = {
  title: { absolute: 'About Hikelah! and Reuben' },
  description: 'Why Hikelah exists, who builds it, and where its trail, weather and attraction information comes from.',
};

const sources = [
  {
    name: 'Paths and closures',
    what: 'Trail paths and park connector loops come from NParks, through data.gov.sg. Closures are checked by hand against the notices on its website.',
  },
  {
    name: 'MRT exits',
    what: 'Station exits come from LTA, through data.gov.sg. Hikelah picks where each trail starts, and walking times are our own estimates.',
  },
  {
    name: 'Weather',
    what: 'Live readings and forecasts come from NEA, through data.gov.sg.',
  },
  {
    name: 'Nearby attractions',
    what: 'Places to visit come from the Singapore Tourism Board, through data.gov.sg.',
  },
  {
    name: 'Maps and directions',
    what: 'Google Maps draws the maps, and takes over when you tap for directions.',
  },
];

const button =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 font-semibold focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sun';

export default function AboutMePage() {
  return (
    <div className="text-ink">
      {/* Hero */}
      <section className="px-3 sm:px-4 pt-2">
        <div className="container mx-auto rounded-[2rem] bg-brand-deep text-brand-bg overflow-hidden">
          <div className="grid items-center gap-8 px-6 py-10 sm:px-10 md:grid-cols-2 md:py-14">
            <div>
              <p className="font-semibold uppercase tracking-wider text-sun">About Hikelah</p>
              <h1 className="mt-3 font-display text-[2.4rem] leading-[1.05] font-extrabold sm:text-5xl">
                Hi, I&apos;m Reuben. I made Hikelah to get more families out on Singapore&apos;s trails.
              </h1>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-brand-bg/85">
                It&apos;s a side project I build in my own time, for parents with young kids and anyone curious
                about the green parts of our island.
              </p>
            </div>
            <Image
              src="/assets/img/Reuben_tech4pg.jpg"
              alt="Reuben smiling in front of a colourful mural that reads For Public Good"
              width={1280}
              height={960}
              sizes="(min-width: 768px) 50vw, 100vw"
              priority
              className="w-full rounded-3xl object-cover"
            />
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="container mx-auto px-4 pt-12" aria-labelledby="why">
        <h2 id="why" className="font-display text-4xl font-bold text-brand-deep">
          Why Hikelah exists
        </h2>
        <div className="mt-4 max-w-2xl space-y-4 text-lg leading-relaxed text-ink/85">
          <p>
            Planning a walk with kids shouldn&apos;t take a whole evening of research. Parks, park connectors,
            footpaths and MRT stations are looked after by different agencies, so what you need for one walk is spread
            across many sites. When it&apos;s hard to tell whether there&apos;s a toilet, some shade or an MRT nearby, a
            lot of people just stay home.
          </p>
          <p>Hikelah puts those answers in one place, so you can pick an easy trail and set off with fewer surprises.</p>
        </div>
      </section>

      {/* Story and about me */}
      <section className="container mx-auto px-4 pt-12">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-[2rem] bg-brand-pale px-6 py-8 sm:px-8">
            <h2 className="font-display text-3xl font-bold text-brand-deep">How it started</h2>
            <p className="mt-3 leading-relaxed text-ink/85">
              I built the first version on my own in May 2024, through a Tech Up programme, as a simple trail finder
              that used open data from data.gov.sg.
            </p>
            <p className="mt-3 leading-relaxed text-ink/85">
              Now I&apos;m growing it into a simpler, family-friendly take on trail apps: fewer features, and clearer
              answers to the questions parents actually ask.
            </p>
          </div>
          <div className="rounded-[2rem] border border-brand-dark/10 bg-white px-6 py-8 sm:px-8">
            <h2 className="font-display text-3xl font-bold text-brand-deep">A bit about me</h2>
            <p className="mt-3 leading-relaxed text-ink/85">
              By day I&apos;m a product manager at GovTech, Singapore&apos;s government technology agency, and I&apos;ve
              worked on data and digital government since 2022. I studied political science and communication at SMU.
              Hikelah is a personal project, separate from my job.
            </p>
            <p className="mt-3 leading-relaxed text-ink/85">
              Away from the screen you&apos;ll find me trekking, planning the next trip, or at the piano, guitar or
              drums.
            </p>
          </div>
        </div>
      </section>

      {/* Data sources */}
      <section className="container mx-auto px-4 pt-12" aria-labelledby="sources">
        <h2 id="sources" className="font-display text-4xl font-bold text-brand-deep">
          Where the information comes from
        </h2>
        <p className="mt-2 max-w-xl text-ink/80">I pick the trails by hand. The rest comes from these sources.</p>
        <dl className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-2">
          {sources.map(({ name, what }) => (
            <div key={name} className="border-l-4 border-sun pl-4">
              <dt className="font-display text-xl font-bold text-brand-dark">{name}</dt>
              <dd className="mt-1 leading-relaxed text-ink/85">{what}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 max-w-2xl text-sm leading-relaxed text-ink/70">
          Hikelah uses open data from data.gov.sg under the terms of the{' '}
          <a href="https://data.gov.sg/open-data-licence" className="underline hover:text-brand-dark">
            Singapore Open Data Licence
          </a>
          . Map lines contain information from {openDataCredit()}, station exits from LTA MRT Station Exit, last updated{' '}
          {datasetUpdatedMonth('exits')}, and paths in some small parks are{' '}
          <a href={OSM_CREDIT.url} className="underline hover:text-brand-dark">
            {OSM_CREDIT.text}
          </a>{' '}
          under the Open Database Licence. Hikelah isn&apos;t run or endorsed by any
          of these organisations. Trail details are a guide, so{' '}
          <Link href="/useful-links#before-you-go" className="underline hover:text-brand-dark">
            check for closures
          </Link>{' '}
          before you go.
        </p>
      </section>

      {/* Measuring: keep this true to lib/analytics.ts */}
      <section id="measuring" className="container mx-auto px-4 pt-12" aria-labelledby="measuring-heading">
        <h2 id="measuring-heading" className="font-display text-4xl font-bold text-brand-deep">
          What Hikelah measures
        </h2>
        <div className="mt-4 max-w-2xl space-y-4 leading-relaxed text-ink/85">
          <p>
            I count visits and taps to see which trails help people and what to fix. That covers the pages you open,
            the trails and filters you pick, when you tap for directions, start a walk or send a trail to someone, whether a
            walk is still open ten minutes later, and any errors you run into.
          </p>
          <p>
            Your browser keeps a random ID, so a second visit isn&apos;t counted as a new person. I don&apos;t know
            your name, and I don&apos;t record your screen.
          </p>
          <p>
            If you tap Near me, your location is used to find the trails nearest you and show you on the map. Once you&apos;ve
            allowed that, it&apos;s also checked when you open a trail, to see if you&apos;re at the start. It isn&apos;t
            saved or sent with these counts.
          </p>
          <p>
            If you tap Start, the map follows you while it&apos;s on your screen. Your location stays on your phone:
            Hikelah never saves it or sends it anywhere. The map is Google&apos;s, so Google can see which part of it
            you&apos;re looking at.
          </p>
          <p>
            The counts go to PostHog, an analytics service in the United States. Like any site you visit, it sees your
            internet address, which gives a rough idea of the city you&apos;re in.
          </p>
          <CountingChoice />
        </div>
      </section>

      {/* Links */}
      <section className="container mx-auto px-4 pt-12">
        <div className="flex flex-col gap-5 rounded-[2rem] bg-brand-pale px-6 py-8 sm:px-10 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-3xl font-bold text-brand-deep">Say hello</h2>
            <p className="mt-2 max-w-lg text-ink/85">
              Hikelah&apos;s code is open on GitHub, and you can find me on LinkedIn too.
            </p>
            <Link
              href="https://www.figma.com/design/Hg7585Wl3wCGZPrZ6a9oTt/1.-HikeLah_Wireframe?node-id=454%3A949&t=eVVKcbRrSnGPu7Um-1"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-block font-semibold text-brand-mid underline underline-offset-4 hover:text-brand-dark"
            >
              See the original 2024 wireframes
            </Link>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <a
              href="https://github.com/ReubenChan96/HikeLah"
              target="_blank"
              rel="noopener noreferrer"
              className={`${button} bg-brand-dark text-white hover:bg-brand-mid`}
            >
              <i className="fab fa-github" aria-hidden="true" /> Hikelah on GitHub
            </a>
            <a
              href="https://www.linkedin.com/in/reubenc96/"
              target="_blank"
              rel="noopener noreferrer"
              className={`${button} border-2 border-brand-dark text-brand-dark hover:bg-white`}
            >
              <i className="fab fa-linkedin" aria-hidden="true" /> Reuben on LinkedIn
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
