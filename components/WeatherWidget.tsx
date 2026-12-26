'use client';

import { useEffect, useState } from 'react';
import { formatPeriod, weatherIcon } from '@/lib/weather';
import { withClosure, type HikeAdvice, type Verdict } from '@/lib/hikeAdvice';
import type { WeatherReport } from '@/lib/neaClient';
import type { ClosureLevel } from '@/lib/closures';

interface WeatherWidgetProps {
  lat: number | null;
  lng: number | null;
  regionKey: string;
  /** How much of the trail is shut; a whole closure outranks the weather. */
  closure: ClosureLevel;
  /** Why, when the whole trail is shut. */
  closureReason: string | null;
}

const VERDICT_STYLE: Record<Verdict, { box: string; icon: string }> = {
  go: { box: 'bg-brand-pale border-brand-light text-brand-dark', icon: 'fas fa-check-circle' },
  caution: { box: 'bg-amber-50 border-amber-400 text-amber-900', icon: 'fas fa-exclamation-circle' },
  wait: { box: 'bg-red-50 border-red-400 text-red-900', icon: 'fas fa-times-circle' },
  unknown: { box: 'bg-gray-50 border-gray-300 text-gray-700', icon: 'fas fa-question-circle' },
};

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Singapore' });

const toKmh = (r: { value: number; unit: string }) => Math.round(/km/i.test(r.unit) ? r.value : r.value * 1.852);

export default function WeatherWidget({ lat, lng, regionKey, closure, closureReason }: WeatherWidgetProps) {
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [report, setReport] = useState<WeatherReport | null>(null);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ region: regionKey });
    // Rounded to about 100 m so nearby trails share one cached answer.
    if (lat !== null && lng !== null) {
      params.set('lat', lat.toFixed(3));
      params.set('lng', lng.toFixed(3));
    }
    fetch(`/api/weather?${params}`, { signal: AbortSignal.timeout(12000) })
      .then(res => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((data: WeatherReport) => {
        if (cancelled) return;
        setReport(data);
        setStatus('ok');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [lat, lng, regionKey]);

  if (status === 'loading') {
    return (
      <p className="text-gray-500 text-sm">
        <i className="fas fa-spinner fa-spin mr-1" aria-hidden="true" />Checking the weather near this trail…
      </p>
    );
  }

  if (status === 'error' || !report) {
    const advice = withClosure(
      { verdict: 'unknown', headline: "We couldn't check the weather right now", reasons: [] },
      closure,
      closureReason,
    );
    return <VerdictBox advice={advice} footer="Try again in a few minutes, or check a weather app." />;
  }

  const advice = withClosure(report.advice, closure, closureReason);
  const { temperature, humidity, rainfall, windSpeed } = report.readings;
  const shown = [temperature, humidity, rainfall, windSpeed].filter(r => r !== undefined);
  const stations = new Set(shown.map(r => r.station));
  const nearest = shown[0];

  return (
    <div className="space-y-3">
      <VerdictBox advice={advice} />

      {report.nowcast && (
        <div className="flex items-center gap-3 bg-gradient-to-br from-brand-pale to-[#f0f7e6] rounded-xl p-3">
          <i className={`${weatherIcon(report.nowcast.text)} text-3xl text-brand-dark`} aria-hidden="true" />
          <div>
            <div className="text-xs text-gray-500">Next 2 hours, {report.nowcast.area}</div>
            <div className="font-semibold text-brand-dark text-sm">{report.nowcast.text}</div>
          </div>
        </div>
      )}

      {nearest && (
        <div>
          <p className="text-xs text-gray-500 mb-1.5">
            {stations.size === 1
              ? `Now at ${nearest.station} weather station, ${nearest.distanceKm.toFixed(1)} km away`
              : `Now at the nearest weather stations, up to ${Math.max(...shown.map(r => r.distanceKm)).toFixed(1)} km away`}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {temperature && <Reading label="Temp" value={`${temperature.value.toFixed(1)}°C`} />}
            {humidity && <Reading label="Humidity" value={`${Math.round(humidity.value)}%`} />}
            {rainfall && <Reading label="Rain, 5 min" value={`${rainfall.value.toFixed(1)} mm`} />}
            {windSpeed && <Reading label="Wind" value={`${toKmh(windSpeed)} km/h`} />}
          </div>
        </div>
      )}

      {report.today.length > 0 && (
        <div>
          <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold mb-1.5">
            Coming up
            {report.general?.low != null && report.general?.high != null
              ? `, ${report.general.low}–${report.general.high}°C`
              : ''}
          </p>
          <div className="flex flex-wrap gap-2">
            {report.today.map(p => (
              <div
                key={p.start}
                className="flex-1 min-w-[90px] bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-center"
              >
                <div className="text-[10px] text-gray-500 mb-1">{formatPeriod(p.start, p.end)}</div>
                <i className={`${weatherIcon(p.text)} text-brand-light text-xl block mb-1`} aria-hidden="true" />
                <div className="text-[11px] font-medium text-[#4a5568]">{p.text}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="text-[11px] text-gray-400">
        Source: NEA via data.gov.sg{report.updatedAt ? `, updated ${fmtTime(report.updatedAt)}` : ''}.
        {report.missing.length > 0 && ' Some readings are unavailable right now.'}
      </p>
    </div>
  );
}

function Reading({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gray-50 border border-gray-200 rounded-lg p-2 text-center">
      <div className="text-[10px] uppercase tracking-wider text-gray-500">{label}</div>
      <div className="text-sm font-semibold text-[#2d3748]">{value}</div>
    </div>
  );
}

function VerdictBox({ advice, footer }: { advice: HikeAdvice; footer?: string }) {
  const style = VERDICT_STYLE[advice.verdict];
  return (
    <div className={`border-l-4 rounded-lg p-3 ${style.box}`} role="status">
      <p className="font-bold text-sm">
        <i className={`${style.icon} mr-1.5`} aria-hidden="true" />
        {advice.headline}
      </p>
      {advice.reasons.length > 0 && (
        <ul className="mt-1 text-sm space-y-0.5">
          {advice.reasons.map(r => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      )}
      {footer && <p className="mt-1 text-xs opacity-80">{footer}</p>}
    </div>
  );
}
