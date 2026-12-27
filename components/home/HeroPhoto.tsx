import Image from 'next/image';
import { HERO_PHOTO } from '@/lib/heroPhoto';

// The walkway in the photo, drawn as a trail. Coordinates are pixels of the
// photo at 1200 by 798, so the line stays on the walkway at any size.
const WALKWAY =
  'M670 798L724 732L710 706L590 681L460 665C400 656 330 645 286 621C215 582 186 520 186 465C186 385 225 325 283 300C320 284 355 278 393 276C480 282 535 345 543 425C545 480 535 525 515 561L695 525L695 205';

/** The home page photo, with a dotted trail that draws itself along the walkway (app/home.css). */
export default function HeroPhoto() {
  return (
    <div className="home-view">
      <div className="home-drift absolute inset-0">
        <Image
          src={HERO_PHOTO.src}
          alt={HERO_PHOTO.alt}
          fill
          priority
          sizes="(min-width: 861px) 67vw, 100vw"
          className="object-cover"
        />
        <svg viewBox="0 0 1200 798" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <mask id="hero-walk" maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="798">
              <path className="home-draw" pathLength={1} strokeDasharray="1" d={WALKWAY} fill="none" stroke="#fff" strokeWidth="21" />
            </mask>
          </defs>
          <path
            mask="url(#hero-walk)"
            d={WALKWAY}
            fill="none"
            className="stroke-sun"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray="1 15"
          />
          <g className="home-arrive">
            <circle cx="695" cy="205" r="13" className="fill-sun" />
            <circle cx="695" cy="205" r="4.8" className="fill-brand-deep" />
          </g>
        </svg>
      </div>
      <span className="absolute bottom-5 right-6 rounded-2xl bg-brand-deep px-3.5 py-1.5 text-sm">Southern Ridges</span>
    </div>
  );
}
