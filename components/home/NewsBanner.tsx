import Link from 'next/link';

/** One line under the header when there's something new (lib/releaseNotes.ts); two on the narrowest phones. Its height is --banner-h in app/home.css. */
export default function NewsBanner({ text }: { text: string }) {
  return (
    <Link
      href="/whats-new"
      className="flex min-h-[var(--banner-h)] items-center justify-center gap-2.5 bg-sun px-5 text-[15px] leading-5 text-brand-deep hover:bg-sun-light focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[5px] focus-visible:outline-brand-deep min-[861px]:text-base"
    >
      <span className="font-semibold">{text}</span>
      <span className="underline underline-offset-4">See what&apos;s new</span>
    </Link>
  );
}
