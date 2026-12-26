import { ImageResponse } from 'next/og';
import { AppIcon } from '@/lib/brandImage';

// Browser tab icon. Next.js adds the <link rel="icon"> tag for it.

export const size = { width: 64, height: 64 };
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(<AppIcon size={size.width} />, size);
}
