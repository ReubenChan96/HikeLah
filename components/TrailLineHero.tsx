// The home page's one moment of motion: a park-connector style dashed trail
// draws itself from the MRT to the finish, and each stop pops in as the line
// reaches it. Pure SVG + CSS (see .trail-draw / .trail-stop in globals.css),
// so it needs no JavaScript and stays still for people who prefer less motion.

const STOPS = [
  { x: 40,  y: 285, label: 'Start at the MRT', labelX: 58,  labelY: 268, width: 132, delay: 0.2 },
  { x: 140, y: 205, label: 'Toilet stop',      labelX: 26,  labelY: 176, width: 96,  delay: 0.9 },
  { x: 200, y: 125, label: 'Shady shelter',    labelX: 140, labelY: 80,  width: 112, delay: 1.5 },
  { x: 360, y: 40,  label: 'You did it!',      labelX: 252, labelY: 6,   width: 96,  delay: 2.4 },
];

const TRAIL =
  'M40 285 C 120 290, 170 250, 140 205 S 110 130, 200 125 S 330 185, 320 120 S 300 50, 360 40';

export default function TrailLineHero() {
  return (
    <svg
      viewBox="0 0 400 320"
      className="w-full h-auto max-w-md mx-auto overflow-visible font-display"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <mask id="trail-reveal" maskUnits="userSpaceOnUse">
          <path d={TRAIL} pathLength={1} fill="none" stroke="white" strokeWidth={14} className="trail-draw" />
        </mask>
      </defs>

      {/* Canopy: a few soft tree crowns behind the trail */}
      <g className="fill-brand-light/25">
        <circle cx="300" cy="250" r="46" />
        <circle cx="350" cy="230" r="32" />
        <circle cx="70" cy="110" r="38" />
        <circle cx="30" cy="140" r="26" />
        <circle cx="250" cy="40" r="22" />
      </g>

      {/* Path edge, then the dashed trail revealed by the mask */}
      <path d={TRAIL} fill="none" className="stroke-white/10" strokeWidth={18} strokeLinecap="round" />
      <path
        d={TRAIL}
        fill="none"
        className="stroke-sun"
        strokeWidth={6}
        strokeLinecap="round"
        strokeDasharray="2 14"
        mask="url(#trail-reveal)"
      />

      {STOPS.map((stop, i) => {
        const last = i === STOPS.length - 1;
        return (
          <g key={stop.label} className="trail-stop" style={{ animationDelay: `${stop.delay}s` }}>
            <circle cx={stop.x} cy={stop.y} r={last ? 13 : 10} className={last ? 'fill-sun' : 'fill-brand-bg'} />
            <circle cx={stop.x} cy={stop.y} r={4} className="fill-brand-deep" />
            <rect
              x={stop.labelX}
              y={stop.labelY}
              width={stop.width}
              height={28}
              rx={14}
              className={last ? 'fill-sun' : 'fill-brand-bg'}
            />
            <text
              x={stop.labelX + stop.width / 2}
              y={stop.labelY + 19}
              textAnchor="middle"
              className="fill-brand-deep text-[15px] font-bold"
            >
              {stop.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
