// Hikelah's own line icons, drawn on a 24 by 24 grid. Always decorative: the
// words beside an icon carry the meaning, so screen readers skip them.
const PATHS = {
  compass: 'M21.2 12a9.2 9.2 0 1 1-18.4 0 9.2 9.2 0 0 1 18.4 0zM15.8 8.2l-2.2 5.4-5.4 2.2 2.2-5.4z',
  bookmark: 'M18.5 21L12 16.7 5.5 21V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2z',
  info: 'M21.2 12a9.2 9.2 0 1 1-18.4 0 9.2 9.2 0 0 1 18.4 0zM12 11v5.5M12 7.5v.1',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6L6 18',
  back: 'M15 5l-7 7 7 7',
  share: 'M12 15V3M7.5 7.5L12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7',
  tick: 'M4.5 12.75l4.5 4.5 10.5-10.5',
  warning: 'M12 3.5L21.5 20h-19zM12 10v4.5M12 17.2v.1',
  pin: 'M12 21.5s7-6.2 7-11.5a7 7 0 1 0-14 0c0 5.3 7 11.5 7 11.5zM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
  toilet:
    'M7 12h13a1 1 0 0 1 1 1 5 5 0 0 1-5 5h-.6a.5.5 0 0 0-.42.77l1.54 2.47a.5.5 0 0 1-.42.76H5.4a.5.5 0 0 1-.42-.76L7 18M8 18a5 5 0 0 1-5-5V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8',
  shelter: 'M2.5 10.5L12 4l9.5 6.5zM5.5 10.5V20M18.5 10.5V20M9 16.5h6',
  wheelchair:
    'M17.2 4a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0zM18 19l1-7-6 1M5 8l3-3 5.5 3-2.36 3.5M4.24 14.5a5 5 0 0 0 6.88 6M13.76 17.5a5 5 0 0 0-6.88-6',
  paw: 'M12 12.5c-2.6 0-5 2.5-5 4.9 0 1.7 1.3 2.6 2.7 2.6.9 0 1.5-.4 2.3-.4s1.4.4 2.3.4c1.4 0 2.7-.9 2.7-2.6 0-2.4-2.4-4.9-5-4.9zM6.3 11a1.6 2 0 1 1-3.2 0 1.6 2 0 0 1 3.2 0zM10.9 6.5a1.6 2.2 0 1 1-3.2 0 1.6 2.2 0 0 1 3.2 0zM16.3 6.5a1.6 2.2 0 1 1-3.2 0 1.6 2.2 0 0 1 3.2 0zM20.9 11a1.6 2 0 1 1-3.2 0 1.6 2 0 0 1 3.2 0z',
  leaf: 'M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10zM2 21c0-3 1.85-5.4 5.1-6C9.5 14.5 12 13 13 12',
  bird: 'M16 7h.01M3.4 18H12a8 8 0 0 0 8-8V7a4 4 0 0 0-7.3-2.3L2 20M20 7l2 .5-2 .5M10 18v3M14 17.75V21M7 18a6 6 0 0 0 3.8-10.6',
  aim: 'M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM12 2v3M12 19v3M2 12h3M19 12h3M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
  train:
    'M8.5 2.5h7A3.5 3.5 0 0 1 19 6v7.5a3.5 3.5 0 0 1-3.5 3.5h-7A3.5 3.5 0 0 1 5 13.5V6a3.5 3.5 0 0 1 3.5-3.5zM5 10.5h14M8.6 13.8h.01M15.4 13.8h.01M8.5 17l-2 4.5M15.5 17l2 4.5M7.6 19.5h8.8',
  barrier:
    'M3.2 6h17.6A1.2 1.2 0 0 1 22 7.2v5.6a1.2 1.2 0 0 1-1.2 1.2H3.2A1.2 1.2 0 0 1 2 12.8V7.2A1.2 1.2 0 0 1 3.2 6zM6.5 14v7M17.5 14v7M6.5 3v3M17.5 3v3M6 14l5-8M12.5 14l5-8',
} as const;

export type IconName = keyof typeof PATHS;

interface LineIconProps {
  name: IconName;
  /** Width and height in pixels. */
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export default function LineIcon({ name, size = 24, strokeWidth = 1.8, className = '' }: LineIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`flex-none ${className}`}
      aria-hidden="true"
    >
      {/* pathLength lets the home page draw an icon as it scrolls into view. */}
      <path d={PATHS[name]} pathLength={1} />
    </svg>
  );
}
