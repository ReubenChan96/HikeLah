import { ImageResponse } from 'next/og';
import { AppIcon } from '@/lib/brandImage';

// Home screen icon for "Add to Home Screen" on iPhone. iOS rounds the corners itself.

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(<AppIcon size={size.width} rounded={false} />, size);
}
