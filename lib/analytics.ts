import posthog, { type PostHogConfig } from 'posthog-js';
import { SITE_URL } from '@/lib/site';

// Everything Hikelah sends to PostHog on purpose. docs/measurement.md says which
// question each event answers. If you add one, add its question there, and keep
// the "What Hikelah measures" part of the About page true.

/** Event names and what they carry. PostHog adds the page ($pathname) itself. Never add a visitor's location. */
export interface AnalyticsEvents {
  /** Someone sees one trail's details, on its page or in the Explore panel. */
  trail_opened: { trail: string };
  /** Someone hands the trip to Google Maps: to the start, along the route, or from an MRT exit. */
  directions_opened: { trail: string; to: 'start' | 'route' | 'mrt' };
  /** Someone taps Start, wherever they are. Never add whether they were at the trail. */
  trail_started: { trail: string };
  /** A started walk is open on screen ten minutes later. A time, never a place. */
  walk_still_open: { trail: string };
  /** Someone sends a trail to another person. */
  trail_shared: { trail: string; how: 'share_sheet' | 'copied' };
  /** Someone picks an Explore filter: everything that's on now, and how many trails match. */
  trails_filtered: { filters: string[]; results: number };
}

/** Browser settings for PostHog. The two "disable" lines hold even if someone turns the feature on in PostHog. */
export const POSTHOG_OPTIONS = {
  api_host: '/ingest', // through our own domain, see the rewrites in next.config.ts
  ui_host: 'https://us.posthog.com',
  defaults: '2026-01-30',
  capture_exceptions: true,
  advanced_disable_feature_flags: true,
  disable_surveys: true,
  disable_session_recording: true, // the About page promises we don't record screens
} satisfies Partial<PostHogConfig>;

/** Only the real site counts. Previews and localhost would mix our own testing into the numbers. */
export function isLiveSite(host: string, siteUrl: string = SITE_URL): boolean {
  return host === new URL(siteUrl).host;
}

export function track<Name extends keyof AnalyticsEvents>(name: Name, properties: AnalyticsEvents[Name]): void {
  if (posthog.__loaded) posthog.capture(name, properties);
  // Previews and localhost: shows in the browser console what the live site would send.
  else console.debug('[analytics, not sent]', name, properties);
}

/** Whether this browser's visits are counted. "unavailable" means PostHog isn't running, e.g. on a preview. */
export type Counting = 'on' | 'off' | 'unavailable';

export function countingState(): Counting {
  if (!posthog.__loaded) return 'unavailable';
  return posthog.has_opted_out_capturing() ? 'off' : 'on';
}

export function setCounting(on: boolean): Counting {
  if (posthog.__loaded) {
    if (on) posthog.opt_in_capturing();
    else posthog.opt_out_capturing();
  }
  return countingState();
}
