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

interface MapKeyProps {
  /** Dotted links are on this map. */
  links?: boolean;
  /** The NParks paths are on this map. */
  paths?: boolean;
  /** Numbered attraction pins are on this map. */
  places?: boolean;
  className?: string;
}

/** What each line and pin on the map means, drawn from the same styles as the map. */
export default function MapKey({ links = false, paths = false, places = false, className = '' }: MapKeyProps) {
  return (
    <ul className={`text-xs text-ink ${className}`} aria-label="Map key">
      <li className="flex items-center gap-2">
        <LineSwatch colour={TRAIL_LINE.colour} pattern="solid" thick />
        {TRAIL_LINE.label}
      </li>
      {links && (
        <li className="flex items-center gap-2">
          <LineSwatch colour={SUGGESTED_LINK.colour} pattern="dots" />
          {SUGGESTED_LINK.label}: not a mapped path
        </li>
      )}
      {paths &&
        TRAIL_LINE_STYLES.map(style => (
          <li key={style.label} className="flex items-center gap-2">
            <LineSwatch colour={style.colour} pattern={style.pattern} />
            {style.label}
          </li>
        ))}
      {places && (
        <li className="flex items-center gap-2">
          <svg width="30" height="16" viewBox="0 0 30 16" className="flex-none" aria-hidden="true">
            <circle cx="15" cy="8" r="6.5" fill={EDGE_COLOUR} stroke={PLACE_COLOUR} strokeWidth="2" />
            <text x="15" y="11.2" textAnchor="middle" fontSize="9" fontWeight="700" fill={PLACE_COLOUR}>1</text>
          </svg>
          Nearby attractions
        </li>
      )}
    </ul>
  );
}
