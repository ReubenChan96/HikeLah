// Drawings for generated images (favicon, Apple touch icon, link preview).
// next/og renders these with Satori, which supports flexbox and inline styles
// only, so the signpost is built from plain boxes.

export const BRAND = {
  deep: '#24380A',
  dark: '#3D550C',
  bg: '#FFF9EC',
  sun: '#F6B93B',
  sunLight: '#FAD27A',
};

/** A signpost: one post and two arrow boards. `size` is the square it fits in. */
export function Signpost({ size }: { size: number }) {
  const u = size / 32; // drawn on a 32-unit grid
  const board = (top: number, left: number, width: number, colour: string, point: 'left' | 'right') => (
    <div
      style={{
        position: 'absolute',
        top: top * u,
        left: left * u,
        width: width * u,
        height: 6 * u,
        background: colour,
        borderRadius: point === 'right' ? `${1 * u}px ${3 * u}px ${3 * u}px ${1 * u}px` : `${3 * u}px ${1 * u}px ${1 * u}px ${3 * u}px`,
      }}
    />
  );
  return (
    <div style={{ position: 'relative', width: size, height: size, display: 'flex' }}>
      <div style={{ position: 'absolute', left: 14.5 * u, top: 4 * u, width: 3 * u, height: 25 * u, background: BRAND.bg, borderRadius: u }} />
      {board(6, 7, 19, BRAND.sun, 'right')}
      {board(14, 6, 18, BRAND.sunLight, 'left')}
      <div style={{ position: 'absolute', left: 10 * u, top: 27.5 * u, width: 12 * u, height: 2.5 * u, background: '#6BA51A', borderRadius: 2 * u }} />
    </div>
  );
}

/** The app icon: the signpost on a dark green rounded square. */
export function AppIcon({ size, rounded = true, background = BRAND.deep }: { size: number; rounded?: boolean; background?: string }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background,
        borderRadius: rounded ? size * 0.22 : 0,
      }}
    >
      <Signpost size={size * 0.86} />
    </div>
  );
}
