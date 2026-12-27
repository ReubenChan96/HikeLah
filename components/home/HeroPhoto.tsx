import Image from 'next/image';
import { HERO_PHOTO } from '@/lib/heroPhoto';

// The walkway in the photo, drawn as a trail. Coordinates are pixels of the
// photo at 1200 by 798, so the line stays on the walkway at any size.
const WALKWAY =
  'M670 798L724 732L710 706L590 681L460 660C400 651 330 643 286 621C215 582 186 520 186 465C186 385 225 325 283 300C315 287 350 282 393 284C480 282 535 345 542 425C546 480 535 525 515 561L695 525L698 165';

// What covers that walkway in the photo, so the trail passes underneath: the
// upper walkway, a palm leaf, the trees inside the loop and the tall tree.
const COVER =
  'M460 620H498L456 684H417Z' +
  'M186 346L204 350L224 360L236 374L222 374L206 372L196 360Z' +
  'M332 304L336 296L342 285L352 282L372 284L384 280L396 277L402 262L545 262L556 412V436L548 432L540 434L534 428L526 430L520 424L524 436L532 446L533 458L537 468L546 474L548 484L540 494L537 500L534 510L520 520L514 530L505 540H332Z' +
  'M660 214L680 214L694 216L702 208L712 212L716 226L732 230L722 242L714 250L722 262L712 276L742 284L748 306L728 330L724 356L708 362L700 372L708 384L706 396L699 406L688 402L680 408H660Z';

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
              <path d={COVER} fill="#000" />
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
            <circle cx="698" cy="165" r="13" className="fill-sun" />
            <circle cx="698" cy="165" r="4.8" className="fill-brand-deep" />
          </g>
        </svg>
      </div>
      <span className="absolute bottom-5 right-6 rounded-2xl bg-brand-deep px-3.5 py-1.5 text-sm">Southern Ridges</span>
    </div>
  );
}
