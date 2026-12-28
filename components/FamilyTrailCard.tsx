import Image from 'next/image';
import Link from 'next/link';
import type { FamilyTrail } from '@/lib/familyTrails';
import LineIcon from './LineIcon';
import StationTag from './StationTag';

/** A tall photo card on the home page. The row it sits in (.home-trio, app/home.css) widens the one you point at. */
export default function FamilyTrailCard({ trail }: { trail: FamilyTrail }) {
  const facilities = [
    trail.toilets && 'Toilets',
    trail.shelters && 'Shelters',
    trail.stepFree && 'Wheelchair accessible',
  ].filter((f): f is string => Boolean(f));

  return (
    <Link
      href={`/trails/${trail.id}`}
      className="relative block h-full overflow-clip rounded-3xl bg-brand-deep text-brand-bg focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[-8px] focus-visible:outline-sun"
    >
      <div className="home-pan absolute inset-x-0 -top-[8%] h-[116%]">
        <Image src={trail.imageUrl} alt="" fill sizes="(min-width: 861px) 580px, 84vw" className="object-cover" />
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(36,56,10,0)_38%,rgba(36,56,10,.82)_66%,rgba(36,56,10,.96)_100%)]" />
      <div className="absolute bottom-[26px] left-[26px] flex w-[min(260px,_calc(100%_-_52px))] flex-col gap-2.5 text-[15px] leading-[22px]">
        <h3 className="font-display text-[28px] font-semibold leading-[31px]">{trail.name}</h3>
        {trail.lengthKm !== null && (
          <p className="text-[17px] font-semibold text-sun-light">
            {trail.lengthKm} km{trail.duration ? `, about ${trail.duration}` : ''}
          </p>
        )}
        <ul className="flex flex-wrap gap-x-4 gap-y-1" aria-label="Facilities">
          {facilities.map(f => (
            <li key={f} className="inline-flex items-center gap-1.5">
              <LineIcon name="tick" size={15} strokeWidth={2.7} className="text-sun" />
              {f}
            </li>
          ))}
        </ul>
        {trail.station && <p><StationTag station={trail.station} /></p>}
      </div>
    </Link>
  );
}
