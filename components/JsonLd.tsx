import { jsonLdScript } from '@/lib/structuredData';

/** Renders schema.org structured data for search engines (not visible on the page). */
export default function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(data) }} />;
}
