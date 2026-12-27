import Image from 'next/image';

// The bridge in the photo, drawn as a trail. Coordinates are pixels of the
// photo at 900 by 643, so the line stays on the bridge at any size.
const BRIDGE =
  'M150 440L360 474L620 510C690 519 724 520 723 470C722 426 716 392 690 373C640 342 560 311 490 283L340 207C305 191 288 179 306 175L334 171';

/** The home page photo, with a dotted trail that draws itself along the bridge (app/home.css). */
export default function HeroPhoto() {
  return (
    <div className="home-view">
      <div className="home-drift absolute inset-0">
        <Image
          src="/assets/img/home-hero.webp"
          alt="Elevated walkway winding through the forest at the Southern Ridges"
          fill
          priority
          sizes="(min-width: 861px) 67vw, 100vw"
          className="object-cover"
        />
        <svg viewBox="0 0 900 643" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <mask id="hero-walk" maskUnits="userSpaceOnUse" x="0" y="0" width="900" height="643">
              <path className="home-draw" pathLength={1} strokeDasharray="1" d={BRIDGE} fill="none" stroke="#fff" strokeWidth="16" />
            </mask>
          </defs>
          <path
            mask="url(#hero-walk)"
            d={BRIDGE}
            fill="none"
            className="stroke-sun"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray="1 11"
          />
          <g className="home-arrive">
            <circle cx="338" cy="170" r="10" className="fill-sun" />
            <circle cx="338" cy="170" r="3.6" className="fill-brand-deep" />
          </g>
        </svg>
      </div>
      <span className="absolute bottom-5 right-6 rounded-2xl bg-brand-deep px-3.5 py-1.5 text-sm">Southern Ridges</span>
    </div>
  );
}
