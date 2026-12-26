import type { Metadata } from 'next';
import Link from 'next/link';
import { Baloo_2 } from 'next/font/google';
import { LINK_GROUPS, linkSource, trailGuides, type UsefulLink } from '@/lib/usefulLinks';
import { trailMetadata } from '@/lib/trailMetadata';

const display = Baloo_2({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-display' });

export const metadata: Metadata = {
  title: 'Useful Links — Hikelah!',
  description:
    'Checked, official links for a family walk in Singapore: weather, closures, guided walks, wildlife tips and a guide for every Hikelah trail.',
};

const focusRing =
  'focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sun';

function SourceLine({ href }: { href: string }) {
  const source = linkSource(href);
  return (
    <span className="flex items-center gap-1.5 text-xs text-ink/60">
      {source.official && <i className="fas fa-check-circle text-brand-light" aria-hidden="true" />}
      {source.publisher}
      {source.official && <span className="sr-only">(official source)</span>}
      <i className="fas fa-external-link-alt ml-auto text-[10px] text-ink/40" aria-hidden="true" />
    </span>
  );
}

function LinkCard({ link }: { link: UsefulLink }) {
  return (
    <a
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
      className={`group flex h-full flex-col rounded-2xl border border-brand-dark/10 bg-white p-5 no-underline shadow-sm transition hover:-translate-y-0.5 hover:border-brand-light hover:shadow-md ${focusRing}`}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          aria-hidden="true"
          className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-brand-pale text-lg text-brand-mid transition group-hover:bg-brand-light group-hover:text-white"
        >
          <i className={link.icon} />
        </span>
        {link.tag && (
          <span className="rounded-full bg-sun/30 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-brand-deep">
            {link.tag}
          </span>
        )}
      </div>
      <h3 className="mt-3 text-lg font-bold leading-snug text-ink">{link.title}</h3>
      <p className="mt-1 flex-1 text-sm leading-relaxed text-ink/75">{link.desc}</p>
      <div className="mt-4 border-t border-brand-dark/10 pt-3">
        <SourceLine href={link.href} />
      </div>
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}

const SECTIONS = [
  ...LINK_GROUPS.map(g => ({ id: g.id, title: g.title, icon: g.icon })),
  { id: 'trail-guides', title: 'Trail guides', icon: 'fas fa-book-open' },
];

export default function UsefulLinksPage() {
  const guides = trailGuides(trailMetadata);
  const linkCount = LINK_GROUPS.reduce((n, g) => n + g.links.length, 0);

  return (
    <div className={`${display.variable} pb-12 text-ink`}>
      {/* Hero */}
      <section className="px-3 pt-2 sm:px-4">
        <div className="container relative mx-auto overflow-hidden rounded-[2rem] bg-brand-deep px-6 py-10 text-brand-bg sm:px-10 md:py-14">
          <i
            className="fas fa-map-signs pointer-events-none absolute -bottom-8 -right-6 text-[11rem] text-brand-bg/5 sm:text-[14rem]"
            aria-hidden="true"
          />
          <p className="text-sm font-semibold uppercase tracking-widest text-sun">Plan like a local</p>
          <h1 className="mt-2 font-display text-[2.6rem] font-extrabold leading-[1.05] sm:text-6xl">Useful links</h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-brand-bg/85">
            The pages we check before a family walk: today&apos;s weather and closures, free guided walks, what to do
            if you meet a monkey, and a guide for every trail.
          </p>
          <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-brand-bg/70">
            <span>
              <i className="fas fa-link mr-1.5 text-sun" aria-hidden="true" />
              {linkCount} hand-picked links
            </span>
            <span>
              <i className="fas fa-book-open mr-1.5 text-sun" aria-hidden="true" />
              {guides.length} trail guides
            </span>
            <span>
              <i className="fas fa-check-circle mr-1.5 text-sun" aria-hidden="true" />
              Checked Dec 2026
            </span>
          </p>
        </div>
      </section>

      {/* Jump to a section: scrolls sideways on phones */}
      <nav aria-label="Sections on this page" className="container mx-auto mt-5 px-4">
        <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:flex-wrap">
          {SECTIONS.map(s => (
            <li key={s.id} className="flex-shrink-0">
              <a
                href={`#${s.id}`}
                className={`inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-brand-dark/15 bg-white px-4 text-sm font-semibold text-brand-dark no-underline hover:border-brand-dark ${focusRing}`}
              >
                <i className={s.icon} aria-hidden="true" />
                {s.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="container mx-auto space-y-12 px-4 pt-8">
        {/* Link groups */}
        {LINK_GROUPS.map(group => (
          <section key={group.id} id={group.id} aria-labelledby={`${group.id}-title`} className="scroll-mt-24">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl text-xl shadow-sm ${group.accent}`}
              >
                <i className={group.icon} />
              </span>
              <div>
                <h2
                  id={`${group.id}-title`}
                  className="font-display text-2xl font-bold leading-tight text-brand-deep sm:text-3xl"
                >
                  {group.title}
                </h2>
                <p className="text-sm text-ink/70 sm:text-base">{group.blurb}</p>
              </div>
            </div>
            <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {group.links.map(link => (
                <li key={link.href}>
                  <LinkCard link={link} />
                </li>
              ))}
            </ul>
          </section>
        ))}

        {/* A guide for every trail */}
        <section id="trail-guides" aria-labelledby="trail-guides-title" className="scroll-mt-24">
          <div className="rounded-[2rem] bg-brand-pale px-5 py-8 sm:px-8">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-white text-xl text-brand-mid shadow-sm"
              >
                <i className="fas fa-book-open" />
              </span>
              <div>
                <h2
                  id="trail-guides-title"
                  className="font-display text-2xl font-bold leading-tight text-brand-deep sm:text-3xl"
                >
                  A guide for every trail
                </h2>
                <p className="text-sm text-ink/70 sm:text-base">
                  Official guides come first. Each trail page links its guide too.
                </p>
              </div>
            </div>
            <ul className="mt-5 grid grid-cols-1 gap-2 md:grid-cols-2">
              {guides.map(g => (
                <li key={g.trail}>
                  <a
                    href={g.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex min-h-12 items-center gap-3 rounded-xl bg-white px-4 py-3 no-underline shadow-sm transition hover:shadow-md ${focusRing}`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-snug text-ink">{g.trail}</span>
                      <span className="block text-xs text-ink/60">
                        {g.source.official ? 'Official guide' : 'Guide'} by {g.source.publisher}
                      </span>
                    </span>
                    {g.source.official && (
                      <span className="rounded-full bg-brand-pale px-2 py-0.5 text-[11px] font-bold text-brand-mid">
                        Official
                      </span>
                    )}
                    <i className="fas fa-external-link-alt text-xs text-ink/40" aria-hidden="true" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Missing a link? */}
        <section className="flex flex-col gap-4 rounded-[2rem] border-2 border-dashed border-brand-dark/20 px-6 py-7 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-brand-deep">Know a link we&apos;re missing?</h2>
            <p className="mt-1 text-ink/75">Tell us the pages you use before a walk and we&apos;ll add the good ones.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <a
              href="mailto:reubenc24@hotmail.com"
              className={`inline-flex min-h-12 items-center justify-center rounded-full bg-brand-dark px-6 font-semibold text-white no-underline hover:bg-brand-mid ${focusRing}`}
            >
              <i className="fas fa-envelope mr-2" aria-hidden="true" />
              Email us
            </a>
            <Link
              href="/explore"
              className={`inline-flex min-h-12 items-center justify-center rounded-full border-2 border-brand-dark px-6 font-semibold text-brand-dark no-underline hover:bg-white ${focusRing}`}
            >
              Find a trail
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
