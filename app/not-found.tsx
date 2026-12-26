import type { Metadata } from 'next';
import StatePage from '@/components/states/StatePage';

// Shown for unknown URLs and for notFound() (e.g. /trails/999).

export const metadata: Metadata = {
  title: 'Page not found — Hikelah!',
};

export default function NotFound() {
  return (
    <StatePage eyebrow="404" title="This trail doesn’t go anywhere">
      <p>We couldn’t find that page. It may have moved, or the link has a typo.</p>
    </StatePage>
  );
}
