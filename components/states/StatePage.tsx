import Link from 'next/link';

// Shared layout for the 404 and error pages: a short message and a way back.

type Props = {
  eyebrow: string;
  title: string;
  children: React.ReactNode;
  /** Extra buttons (e.g. "Try again") shown before the default links. */
  actions?: React.ReactNode;
};

export const primaryButton =
  'inline-flex min-h-12 items-center justify-center rounded-full bg-brand-dark px-7 text-lg font-semibold text-white hover:bg-brand-mid focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sun';

const secondaryButton =
  'inline-flex min-h-12 items-center justify-center rounded-full border-2 border-brand-dark/40 px-7 text-lg font-semibold text-brand-dark hover:bg-brand-pale focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sun';

export default function StatePage({ eyebrow, title, children, actions }: Props) {
  return (
    <section className="container mx-auto px-4 py-16 text-ink sm:py-24">
      <div className="mx-auto max-w-xl text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-mid">{eyebrow}</p>
        <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-brand-deep sm:text-5xl">{title}</h1>
        <div className="mt-4 text-lg leading-relaxed text-ink/80">{children}</div>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          {actions}
          <Link href="/explore" className={actions ? secondaryButton : primaryButton}>
            Explore trails
          </Link>
          <Link href="/" className={secondaryButton}>
            Home
          </Link>
        </div>
      </div>
    </section>
  );
}
