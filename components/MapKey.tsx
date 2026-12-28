import { EDGE_COLOUR, MIN_LINE_WEIGHT, NEARBY_PATH, PLACE_COLOUR, SUGGESTED_LINK, TRAIL_LINE, TRAIL_LINE_STYLES, YOU, type LinePattern } from '@/lib/trailLines';
import { PIN_PATH } from '@/lib/trailOverlay';

type Swatch = LinePattern | 'dots';

function LineSwatch({ colour, pattern }: { colour: string; pattern: Swatch }) {
  return (
    <svg width="30" height="12" viewBox="0 0 30 12" className="flex-none" aria-hidden="true">
      {pattern === 'dots' ? (
        [4, 11.5, 19, 26.5].map(x => <circle key={x} cx={x} cy="6" r="2.6" fill={colour} />)
      ) : (
        <line x1="1" y1="6" x2="29" y2="6" stroke={colour} strokeWidth={MIN_LINE_WEIGHT} strokeDasharray={pattern === 'dashes' ? '5 4' : undefined} />
      )}
      {pattern === 'ticks' && <path d="M4 2V10M9 2V10M14 2V10M19 2V10M24 2V10" stroke={colour} strokeWidth="1.5" />}
    </svg>
  );
}

function NearbySwatch() {
  return (
    <svg width="30" height="12" viewBox="0 0 30 12" className="flex-none" aria-hidden="true">
      <line x1="6" y1="6" x2="24" y2="6" stroke={NEARBY_PATH.band} strokeWidth={NEARBY_PATH.bandWeight} strokeLinecap="round" />
      <line x1="4" y1="6" x2="26" y2="6" stroke={NEARBY_PATH.colour} strokeWidth={MIN_LINE_WEIGHT - 1} />
    </svg>
  );
}

function TrailSwatch() {
  return (
    <svg width="30" height="12" viewBox="0 0 30 12" className="flex-none" aria-hidden="true">
      <line x1="5" y1="6" x2="25" y2="6" stroke={TRAIL_LINE.colour} strokeWidth="8" strokeLinecap="round" />
      {[5, 11.7, 18.3, 25].map(x => <circle key={x} cx={x} cy="6" r="1.6" fill={TRAIL_LINE.stitch} />)}
    </svg>
  );
}

function PinSwatch({ fill, ring, text }: { fill: string; ring: string; text?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" className="flex-none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" fill={fill} stroke={ring} strokeWidth="2" />
      {text && (
        <text x="8" y="11.2" textAnchor="middle" fontSize="9" fontWeight="700" fill={ring}>
          {text}
        </text>
      )}
    </svg>
  );
}

function TrailPinSwatch() {
  return (
    <span className="relative inline-block h-6 w-[30px] flex-none text-center" aria-hidden="true">
      <svg width="18" height="24" viewBox="-11 -29 22 30" className="absolute inset-x-0 mx-auto">
        <path d={PIN_PATH} fill={TRAIL_LINE.colour} stroke={EDGE_COLOUR} strokeWidth="1.5" />
      </svg>
      <i className="fas fa-hiking relative top-[3px] text-[9px] leading-none" style={{ color: TRAIL_LINE.stitch }} />
    </span>
  );
}

function YouSwatch() {
  return (
    <span className="inline-flex w-[30px] flex-none justify-center" aria-hidden="true">
      <span
        className="inline-flex h-5 w-5 items-center justify-center rounded-full border-2 text-[10px]"
        style={{ backgroundColor: YOU.colour, borderColor: YOU.ring, color: YOU.ring }}
      >
        <i className="fas fa-walking" />
      </span>
    </span>
  );
}

interface MapKeyProps {
  /** Where the user is shows on this map. */
  you?: boolean;
  /** Every trail has a pin on this map, to tap. */
  pins?: boolean;
  /** The trail's own line is on this map (we have no lines for a few trails). */
  trail?: boolean;
  /** The paths around an open trail are on this map. */
  nearby?: boolean;
  /** Dotted links are on this map. */
  links?: boolean;
  /** MRT exit tags are on this map. */
  exits?: boolean;
  /** The NParks paths are on this map. */
  paths?: boolean;
  /** Numbered attraction pins are on this map. */
  places?: boolean;
  className?: string;
}

/** What each line and pin on the map means, drawn from the same styles as the map. */
export default function MapKey({
  you = false,
  pins = false,
  trail = true,
  nearby = false,
  links = false,
  exits = false,
  paths = false,
  places = false,
  className = '',
}: MapKeyProps) {
  const row = 'flex items-center gap-2';
  return (
    <ul className={`text-xs text-ink ${className}`} aria-label="Map key">
      {you && (
        <li className={row}>
          <YouSwatch />
          {YOU.label}
        </li>
      )}
      {pins && (
        <li className={row}>
          <TrailPinSwatch />
          A trail: tap to open it
        </li>
      )}
      <li className={row}>
        {trail ? <TrailSwatch /> : <TrailPinSwatch />}
        {TRAIL_LINE.label}
      </li>
      {nearby && (
        <li className={row}>
          <NearbySwatch />
          {NEARBY_PATH.label}
        </li>
      )}
      {links && (
        <li className={row}>
          <LineSwatch colour={SUGGESTED_LINK.colour} pattern="dots" />
          {SUGGESTED_LINK.label}: not a mapped path
        </li>
      )}
      {exits && (
        <li className={row}>
          <PinSwatch fill={SUGGESTED_LINK.colour} ring={EDGE_COLOUR} />
          MRT exit
        </li>
      )}
      {paths &&
        TRAIL_LINE_STYLES.map(style => (
          <li key={style.label} className={row}>
            <LineSwatch colour={style.colour} pattern={style.pattern} />
            {style.label}
          </li>
        ))}
      {places && (
        <li className={row}>
          <PinSwatch fill={EDGE_COLOUR} ring={PLACE_COLOUR} text="1" />
          Nearby attractions
        </li>
      )}
    </ul>
  );
}
