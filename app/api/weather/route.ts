import { NextResponse, type NextRequest } from 'next/server';
import { parseWeatherQuery } from '@/lib/weatherQuery';
import { NEA_REVALIDATE_SECONDS, getWeatherReport } from '@/lib/neaClient';

// GET /api/weather?lat=1.35&lng=103.8&region=central
// NEA weather near a point in Singapore and whether to hike now (lib/hikeAdvice.ts).
// The browser calls this, never data.gov.sg, so the API key stays on the server.

export async function GET(request: NextRequest) {
  const query = parseWeatherQuery(request.nextUrl.searchParams);
  if ('error' in query) return NextResponse.json({ error: query.error }, { status: 400 });

  const report = await getWeatherReport(query);
  const allFailed = report.advice.verdict === 'unknown';
  return NextResponse.json(report, {
    status: allFailed ? 503 : 200,
    headers: {
      // Vercel's CDN keeps each answer for 5 minutes, like the data.gov.sg calls behind it.
      'Cache-Control': allFailed
        ? 'no-store'
        : `public, s-maxage=${NEA_REVALIDATE_SECONDS}, stale-while-revalidate=${NEA_REVALIDATE_SECONDS * 2}`,
    },
  });
}
