'use client';

import { useEffect, useState } from 'react';
import { formatPeriod, nearestArea, weatherIcon, type NowcastArea } from '@/lib/weather';

interface WeatherWidgetProps {
  lat: number | null;
  lng: number | null;
  regionKey: string;
}

interface ForecastPeriod {
  timePeriod: { start: string; end: string };
  regions: Record<string, string>;
}

async function fetchJson(url: string, signal: AbortSignal): Promise<unknown> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`${url} returned ${res.status}`);
  return res.json();
}

export default function WeatherWidget({ lat, lng, regionKey }: WeatherWidgetProps) {
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [areaName, setAreaName] = useState('');
  const [areaForecast, setAreaForecast] = useState('');
  const [periods, setPeriods] = useState<{ time: string; icon: string; label: string }[]>([]);

  useEffect(() => {
    async function load() {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- data.gov.sg responses are untyped JSON
        const [nowcast, forecast]: any[] = await Promise.all([
          fetchJson('https://api-open.data.gov.sg/v2/real-time/api/two-hr-weather', controller.signal),
          fetchJson('https://api-open.data.gov.sg/v2/real-time/api/24hr-weather', controller.signal),
        ]);

        // Nowcast for the area nearest the trail
        const items = nowcast?.data?.items?.[0];
        const areas: NowcastArea[] = nowcast?.data?.area_metadata ?? [];
        const area = items && lat != null && lng != null ? nearestArea(lat, lng, areas) : null;
        const areaNowcast = area
          ? (items.forecasts as { area: string; forecast: string }[]).find(f => f.area === area)?.forecast ?? ''
          : '';

        setAreaName(area ?? '');
        setAreaForecast(areaNowcast);

        // 24hr forecast periods
        const record = forecast?.data?.records?.[0];
        if (record?.periods) {
          setPeriods((record.periods as ForecastPeriod[]).map(p => ({
            time:  formatPeriod(p.timePeriod.start, p.timePeriod.end),
            icon:  weatherIcon(p.regions?.[regionKey] ?? p.regions?.central ?? ''),
            label: p.regions?.[regionKey] ?? p.regions?.central ?? '—',
          })));
        }

        setStatus('ok');
      } catch {
        setStatus('error');
      } finally {
        clearTimeout(timeout);
      }
    }
    load();
  }, [lat, lng, regionKey]);

  return (
    <div>
      {status === 'loading' && (
        <p className="text-gray-500 text-sm">
          <i className="fas fa-spinner fa-spin mr-1" />Loading weather…
        </p>
      )}

      {status === 'error' && (
        <p className="text-gray-500 text-sm">Weather data unavailable.</p>
      )}

      {status === 'ok' && (
        <>
          {/* Nowcast card */}
          <div className="flex items-center gap-4 bg-gradient-to-br from-brand-pale to-[#f0f7e6] rounded-xl p-4 mb-3">
            <i className={`${weatherIcon(areaForecast)} text-4xl text-brand-dark`} />
            <div>
              <div className="font-bold text-brand-dark text-sm">{areaName}</div>
              <div className="text-[#4a5568] text-sm mt-0.5">{areaForecast || '—'}</div>
            </div>
          </div>

          {/* 24hr periods */}
          <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold mb-2">
            Today&apos;s forecast
          </p>
          <div className="flex flex-wrap gap-2">
            {periods.map((p, i) => (
              <div
                key={i}
                className="flex-1 min-w-[90px] bg-gray-50 border border-gray-200 rounded-xl p-3 text-center"
              >
                <div className="text-[10px] text-gray-500 mb-1">{p.time}</div>
                <i className={`${p.icon} text-brand-light text-xl block mb-1`} />
                <div className="text-[11px] font-medium text-[#4a5568]">{p.label}</div>
              </div>
            ))}
          </div>
        </>
      )}

      <p className="text-[11px] text-gray-400 mt-2">Source: data.gov.sg</p>
    </div>
  );
}
