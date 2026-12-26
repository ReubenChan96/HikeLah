import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV === 'development';

const nextConfig: NextConfig = {
  skipTrailingSlashRedirect: true,
  // Credited trail photos come from Wikimedia Commons through next/image, so
  // browsers only ever talk to us. Optimised copies are kept for 31 days: to
  // change a photo, change its URL or file name (docs/photos.md).
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'thumb.wikimedia.org', port: '', pathname: '/wikipedia/commons/thumb/**', search: '' },
    ],
    minimumCacheTTL: 2678400,
  },
  // The trail page re-renders hourly and reads these at runtime
  // (lib/attractionSource.ts), so they ship with its function.
  outputFileTracingIncludes: {
    '/trails/*': [
      './public/data/attractions.geojson',
      './public/data/merged-NParks-tracks.geojson',
      './public/data/mrt-exits.geojson',
      './public/data/park-facilities.geojson',
      './public/data/heritage-trees.geojson',
    ],
  },
  async rewrites() {
    return [
      {
        source: "/ingest/static/:path*",
        destination: "https://us-assets.i.posthog.com/static/:path*",
      },
      {
        source: "/ingest/:path*",
        destination: "https://us.i.posthog.com/:path*",
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://maps.googleapis.com`,
              // fonts.googleapis.com / fonts.gstatic.com: Google Maps loads its Roboto font (our own fonts are self-hosted)
              "style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com https://cdnjs.cloudflare.com",
              "img-src 'self' data: https://maps.gstatic.com https://maps.googleapis.com",
              "connect-src 'self' https://maps.googleapis.com",
              "frame-src 'none'",
            ].join('; '),
          },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
      {
        // Photos and map data in public/ change rarely but keep their names, so
        // cache for a day and refresh in the background for a week after.
        source: '/:dir(assets|data)/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
      },
    ];
  },
};

export default nextConfig;
