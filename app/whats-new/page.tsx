import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { RELEASES, releaseDate, type Snapshot } from '@/lib/releaseNotes';

export const metadata: Metadata = {
  title: "What's new",
  description: 'Release notes for Hikelah: what has changed since the first version in May 2024, with pictures of how it looked.',
  alternates: { canonical: '/whats-new' },
};

const focusRing =
  'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-brand-dark';

/** Phone screens side by side. They scroll sideways where they don't fit, so the words stay readable. */
function Snapshots({ snapshots, label }: { snapshots: Snapshot[]; label: string }) {
  return (
    <div
      role="group"
      aria-label={label}
      // Lets a keyboard scroll it.
      tabIndex={snapshots.length > 1 ? 0 : undefined}
      className="-mx-5 mt-7 flex snap-x snap-proximity scroll-px-5 items-start gap-4 overflow-x-auto px-5 pb-4 pt-1 focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-brand-dark"
    >
      {snapshots.map(({ file, width, height, alt, caption }) => (
        <figure key={file} className="w-[300px] max-w-[80vw] flex-none snap-start">
          <Image
            src={`/assets/release-notes/${file}`}
            alt={alt}
            width={width}
            height={height}
            // Already the right size, so there's nothing for the image optimiser to do.
            unoptimized
            className="h-auto w-full rounded-2xl border border-leaf-line"
          />
          <figcaption className="mt-2.5 text-sm leading-5 text-ink/75">{caption}</figcaption>
        </figure>
      ))}
    </div>
  );
}

export default function WhatsNewPage() {
  return (
    <div className="mx-auto max-w-[1240px] px-5 pt-10 text-[17px] leading-[1.6] text-ink min-[861px]:pt-16">
      <p className="font-semibold text-brand-mid">Release notes</p>
      <h1 className="mt-1 font-display text-[clamp(40px,5vw,64px)] font-semibold leading-[1.05] tracking-[-0.02em] text-brand-deep">
        What&apos;s new on Hikelah
      </h1>
      <p className="mt-4 max-w-[560px]">
        What has changed since the first version in May 2024, with pictures of how it looked along the way. We reopened the old code to
        take the 2024 ones.
      </p>

      {RELEASES.map(release => {
        const id = `release-${release.date}`;
        return (
          <section
            key={release.date}
            aria-labelledby={id}
            className="mt-12 border-t border-leaf-line pt-8 min-[861px]:grid min-[861px]:grid-cols-[220px_minmax(0,1fr)] min-[861px]:gap-x-10"
          >
            <p className="font-semibold text-brand-mid">{releaseDate(release)}</p>
            <div className="min-w-0">
              <h2 id={id} className="mt-1 font-display text-[30px] font-semibold leading-[1.15] text-brand-deep min-[861px]:mt-0 min-[861px]:text-4xl">
                {release.title}
              </h2>
              <p className="mt-3 max-w-[640px]">{release.intro}</p>
              <ul className="mt-4 max-w-[640px] list-disc space-y-2 pl-5 marker:text-brand-light">
                {release.changes.map(change => (
                  <li key={change}>{change}</li>
                ))}
              </ul>
              {release.snapshots.length > 0 && (
                <Snapshots snapshots={release.snapshots} label={`How Hikelah looked, ${releaseDate(release)}`} />
              )}
            </div>
          </section>
        );
      })}

      <p className="mt-12 border-t border-leaf-line pt-8">
        <Link href="/explore" className={`font-semibold text-brand-dark underline underline-offset-[6px] hover:text-brand-deep ${focusRing}`}>
          See all the trails
        </Link>
      </p>
    </div>
  );
}
