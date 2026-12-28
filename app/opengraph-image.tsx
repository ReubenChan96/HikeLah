import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { AppIcon, BRAND } from '@/lib/brandImage';

// The link preview for every page that doesn't set its own image (trail pages
// use their photo). Built once at build time.

export const alt = 'Hikelah! Easy Singapore trails for families';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage() {
  // Satori reads woff but not woff2, so the preview has its own copy of Baloo 2.
  const baloo = await readFile(join(process.cwd(), 'app/fonts/og/Baloo2-latin-800.woff'));

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 72,
          background: BRAND.deep,
          color: BRAND.bg,
          fontFamily: 'Baloo 2',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
          <AppIcon size={120} background={BRAND.dark} />
          <div style={{ fontSize: 96, lineHeight: 1 }}>Hikelah!</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ fontSize: 64, lineHeight: 1.05, color: BRAND.sun }}>Easy Singapore trails for families</div>
          <div style={{ fontSize: 34, lineHeight: 1.3, opacity: 0.85 }}>
            Toilets, shelters and the right MRT station, marked before you go.
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: 'Baloo 2', data: baloo, weight: 800, style: 'normal' }] },
  );
}
