import type { Level } from '@/lib/levels';

// Tailwind classes and icon per level. In components/ so Tailwind sees the class names.
export const LEVEL_STYLES: Record<Level, { badge: string; solid: string; text: string; icon: string }> = {
  basic: { badge: 'bg-green-100 text-green-800', solid: 'bg-green-800', text: 'text-green-800', icon: 'fa-walking' },
  intermediate: { badge: 'bg-orange-100 text-orange-800', solid: 'bg-orange-800', text: 'text-orange-800', icon: 'fa-chart-line' },
  advanced: { badge: 'bg-red-100 text-red-800', solid: 'bg-red-800', text: 'text-red-800', icon: 'fa-mountain' },
};
