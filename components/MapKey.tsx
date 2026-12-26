import { EDGE_COLOUR, PLACE_COLOUR, SUGGESTED_LINK, TRAIL_LINE, TRAIL_LINE_STYLES, type LinePattern } from '@/lib/trailLines';

function LineSwatch({ colour, pattern, thick = false }: { colour: string; pattern: LinePattern | 'dots'; thick?: boolean }) {
  return (
    <svg width="30" height="12" viewBox="0 0 30 12" className="flex-none" aria-hidden="true">
      {thick && <line x1="4" y1="6" x2="26" y2="6" stroke={EDGE_COLOUR} strokeWidth="9" strokeLinecap="round" />}
      {pattern === 'dots' ? (
        [4, 11.5, 19, 26.5].map(x => <circle key={x} cx={x} cy="6" r="2.6" fill={colour} />)
      ) : (
        <line
          x1={thick ? 4 : 1}
          y1="6"
          x2={thick ? 26 : 29}
          y2="6"
          stroke={colour}
          strokeWidth={thick ? 5 : 2}
          strokeLinecap={thick ? 'round' : 'butt'}
          strokeDasharray={pattern === 'dashes' ? '5 4' : undefined}
        />
      )}
      {pattern === 'ticks' && <path d="M4 2V10M9 2V10M14 2V10M19 2V10M24 2V10" stroke={colour} strokeWidth="1.5" />}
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

interface MapKeyProps {
  /** The trail's own line is on this map (we have no lines for a few trails). */
  trail?: boolean;
  /** Dotted links are on this map. */
  links?: boolean;
  /** MRT exit pins are on this map. */
  exits?: boolean;
  /** The NParks paths are on this map. */
  paths?: boolean;
  /** Numbered attraction pins are on this map. */
  places?: boolean;
  className?: string;
}

/** What each line and pin on the map means, drawn from the same styles as the map. */
export default function MapKey({
  trail = true,
  links = false,
  exits = false,
  paths = false,
  places = false,
  className = '',
}: MapKeyProps) {
  const row = 'flex items-center gap-2';
  return (
    <ul className={`text-xs text-ink ${className}`} aria-label="Map key">
      <li className={row}>
        {trail ? <LineSwatch colour={TRAIL_LINE.colour} pattern="solid" thick /> : <PinSwatch fill={TRAIL_LINE.colour} ring={EDGE_COLOUR} />}
        {TRAIL_LINE.label}
      </li>
      {links && (
        <li className={row}>
          <LineSwatch colour={SUGGESTED_LINK.colour} pattern="dots" />
          {SUGGESTED_LINK.label}: not a mapped path
        </li>
      )}
      {exits && (
        <li className={row}>
          <PinSwatch fill={SUGGESTED_LINK.colour} ring={EDGE_COLOUR} text="M" />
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
