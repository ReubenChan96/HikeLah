import type { ClosureLevel } from '@/lib/closures';

// Turns NEA conditions near a trail into one answer: should I hike it today?
// Pure, so every rule is tested in tests/hikeAdvice.test.ts.
//
// The rules are deliberately few and each one gives its reason, because a
// family deciding whether to go needs the why, not a score.

export type Verdict = 'go' | 'caution' | 'wait' | 'unknown';

export interface HikeConditions {
  now: Date;
  /** NEA 2-hour forecast for the town nearest the trail. */
  nowcast: string | null;
  /** Rain in the latest 5 minutes at the nearest rain gauge, mm. */
  rainMm: number | null;
  tempC: number | null;
  humidityPct: number | null;
  windKnots: number | null;
  /** NEA 24-hour forecast periods for the trail's region. */
  periods: { start: string; end: string; text: string }[];
}

export interface HikeAdvice {
  verdict: Verdict;
  headline: string;
  reasons: string[];
}

// Rule thresholds. Change them here and in the tests together.
export const HEAVY_RAIN_MM_5MIN = 1; // about 12 mm an hour: paths flood and turn slippery
export const HOT_C = 33;
export const STRONG_WIND_KNOTS = 22; // about 40 km/h: branches start to fall
export const FIRST_LIGHT_HOUR = 7; // Singapore sunrise is about 7am all year
export const LAST_LIGHT_HOUR = 19; // and sunset about 7pm

const RANK: Record<Verdict, number> = { unknown: -1, go: 0, caution: 1, wait: 2 };

const HEADLINES: Record<Verdict, string> = {
  go: 'Good time to hike',
  caution: 'Fine to go, with care',
  wait: 'Best to wait for now',
  unknown: "We couldn't check the weather right now",
};

const isThundery = (text: string) => /thunder/i.test(text);
const isRainy = (text: string) => /shower|rain|drizzle/i.test(text);

/** The hour in Singapore (UTC+8, no daylight saving). */
export function singaporeHour(date: Date): number {
  return (date.getUTCHours() + 8) % 24;
}

function singaporeTime(iso: string): string {
  return new Date(iso)
    .toLocaleTimeString('en-SG', { hour: 'numeric', hour12: true, timeZone: 'Asia/Singapore' })
    .replace(/\s/g, '')
    .toLowerCase();
}

/** The end of today's daylight, in Singapore time. */
function lastLight(now: Date): Date {
  const sg = new Date(now.getTime() + 8 * 3600_000);
  sg.setUTCHours(LAST_LIGHT_HOUR, 0, 0, 0);
  return new Date(sg.getTime() - 8 * 3600_000);
}

/** The forecast period covering the next 9am in Singapore, if there is one. */
function nextMorning(now: Date, periods: HikeConditions['periods']) {
  const sg = new Date(now.getTime() + 8 * 3600_000);
  if (singaporeHour(now) >= 9) sg.setUTCDate(sg.getUTCDate() + 1);
  sg.setUTCHours(9, 0, 0, 0);
  const nineAm = sg.getTime() - 8 * 3600_000;
  return periods.find(p => new Date(p.start).getTime() <= nineAm && new Date(p.end).getTime() > nineAm) ?? null;
}

export function hikeAdvice(c: HikeConditions): HikeAdvice {
  const hasData =
    c.nowcast !== null || c.rainMm !== null || c.tempC !== null || c.windKnots !== null || c.periods.length > 0;
  if (!hasData) return { verdict: 'unknown', headline: HEADLINES.unknown, reasons: [] };

  let verdict: Verdict = 'go';
  const reasons: string[] = [];
  const add = (level: Verdict, reason: string) => {
    if (RANK[level] > RANK[verdict]) verdict = level;
    reasons.push(reason);
  };

  // Rain and storms near the trail, now and in the next two hours.
  if (c.nowcast && isThundery(c.nowcast)) {
    add('wait', 'Thundery showers are forecast in the next 2 hours. Lightning and falling branches make trails unsafe.');
  }
  if (c.rainMm !== null && c.rainMm >= HEAVY_RAIN_MM_5MIN) {
    add('wait', 'It is raining heavily near the trail right now.');
  } else if (c.rainMm !== null && c.rainMm > 0) {
    add('caution', 'Light rain near the trail now, so paths may be slippery.');
  } else if (c.nowcast && !isThundery(c.nowcast) && isRainy(c.nowcast)) {
    add('caution', `${c.nowcast} forecast in the next 2 hours. Bring a poncho.`);
  }

  // Heat and wind.
  if (c.tempC !== null && c.tempC >= HOT_C) {
    add('caution', `It's ${Math.round(c.tempC)}°C. Bring extra water and rest in the shade.`);
  }
  if (c.windKnots !== null && c.windKnots >= STRONG_WIND_KNOTS) {
    add('caution', 'Strong winds. Watch for falling branches on forest paths.');
  }

  // Daylight.
  const hour = singaporeHour(c.now);
  const dark = hour >= LAST_LIGHT_HOUR || hour < FIRST_LIGHT_HOUR - 1;
  if (dark) {
    add(
      'wait',
      hour >= LAST_LIGHT_HOUR
        ? "It's dark now, and trails are best in daylight. Check again in the morning."
        : "It's still dark. Start after sunrise, around 7am.",
    );
    const morning = nextMorning(c.now, c.periods);
    if (morning) {
      reasons.push(
        isThundery(morning.text)
          ? 'Thundery showers are forecast for the morning too.'
          : `Morning forecast: ${morning.text}.`,
      );
    }
  } else {
    // Storms later today, while there is still light to hike in.
    const now = c.now.getTime();
    const dusk = lastLight(c.now).getTime();
    const stormLater = c.periods.find(p => {
      const start = new Date(p.start).getTime();
      const end = new Date(p.end).getTime();
      return isThundery(p.text) && end > now + 2 * 3600_000 && start < dusk;
    });
    if (stormLater) {
      const from = Math.max(new Date(stormLater.start).getTime(), now + 2 * 3600_000);
      add('caution', `Thundery showers are likely later today, from about ${singaporeTime(new Date(from).toISOString())}. Plan to finish before then.`);
    }
  }

  if (verdict === 'go') {
    if (c.nowcast) reasons.push(`${c.nowcast} forecast for the next 2 hours.`);
    else if (c.rainMm === 0) reasons.push('No rain near the trail right now.');
    else if (c.periods.length > 0) reasons.push('No storms in the forecast for the rest of the day.');
    else reasons.push('Conditions near the trail look fine.');
  }
  return { verdict, headline: HEADLINES[verdict], reasons };
}

/**
 * A trail that is shut end to end overrides the weather. When only part of it
 * is shut you can still go, so the weather stands and the closure is a reminder.
 */
export function withClosure(advice: HikeAdvice, closure: ClosureLevel, reason?: string | null): HikeAdvice {
  if (closure === 'whole') {
    return { verdict: 'wait', headline: 'This trail is closed', reasons: reason ? [reason] : [] };
  }
  if (closure === 'part') {
    return { ...advice, reasons: [...advice.reasons, 'Part of this trail is closed. Check the closure notice on this page first.'] };
  }
  return advice;
}
