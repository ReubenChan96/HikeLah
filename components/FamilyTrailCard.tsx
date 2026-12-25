import Image from 'next/image';
import Link from 'next/link';
import type { FamilyTrail } from '@/lib/familyTrails';

function Check() {
  return (
    <svg viewBox="0 0 16 16" className="w-4 h-4 flex-none" aria-hidden="true" focusable="false">
      <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TrainIcon() {
  return (
    <svg viewBox="0 0 16 16" className="w-4 h-4 flex-none" aria-hidden="true" focusable="false">
      <rect x="3" y="1.5" width="10" height="10" rx="2.5" fill="none" stroke="currentColor" strokeWidth={1.6} />
      <path d="M3 7h10M5.5 14.5l1.5-3M10.5 14.5l-1.5-3" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" />
    </svg>
  );
}

export default function FamilyTrailCard({ trail }: { trail: FamilyTrail }) {
  const facilities = [
    trail.toilets && 'Toilets',
    trail.shelters && 'Shelters',
    trail.stepFree && 'Wheelchair accessible',
  ].filter((f): f is string => Boolean(f));

  return (
    <Link
      href={`/trails/${trail.id}`}
      className="group flex flex-col h-full rounded-3xl bg-white overflow-hidden ring-1 ring-brand-dark/10 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sun"
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <Image
          src={trail.imageUrl}
          alt=""
          fill
          sizes="(min-width: 768px) 33vw, 80vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {trail.lengthKm !== null && (
          <p className="absolute left-3 top-3 rounded-full bg-brand-deep/85 px-3 py-1 text-sm font-semibold text-brand-bg">
            {trail.lengthKm} km{trail.duration ? `, about ${trail.duration}` : ''}
          </p>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="font-display text-2xl font-bold leading-tight text-brand-deep group-hover:underline decoration-sun decoration-4 underline-offset-4">
          {trail.name}
        </h3>

        <ul className="flex flex-wrap gap-2" aria-label="Facilities">
          {facilities.map(f => (
            <li key={f} className="inline-flex items-center gap-1.5 rounded-full bg-brand-pale px-3 py-1 text-sm text-brand-dark">
              <Check />
              {f}
            </li>
          ))}
        </ul>

        {trail.nearestMRT && (
          <p className="mt-auto flex items-center gap-2 text-sm text-ink/80">
            <TrainIcon />
            Near {trail.nearestMRT}
          </p>
        )}
      </div>
    </Link>
  );
}
