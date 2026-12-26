// Trimmed copies of data.gov.sg v2 real-time responses, in the shapes the
// API documents. Station S1 is near MacRitchie, S2 near Pasir Ris.

const stations = [
  { id: 'S1', deviceId: 'S1', name: 'Upper Thomson Road', location: { latitude: 1.3415, longitude: 103.8231 } },
  { id: 'S2', deviceId: 'S2', name: 'Pasir Ris Drive 12', location: { latitude: 1.3721, longitude: 103.9474 } },
];

export function stationBody(values: Record<string, number>, unit: string, timestamp = '2026-12-26T14:00:00+08:00') {
  return {
    code: 0,
    errorMsg: '',
    data: {
      stations,
      readings: [{ timestamp, data: Object.entries(values).map(([stationId, value]) => ({ stationId, value })) }],
      readingType: 'DBT 1M F',
      readingUnit: unit,
    },
  };
}

export function twoHourBody(forecasts: Record<string, string>) {
  return {
    code: 0,
    errorMsg: '',
    data: {
      area_metadata: [
        { name: 'Bishan', label_location: { latitude: 1.350772, longitude: 103.839 } },
        { name: 'Pasir Ris', label_location: { latitude: 1.37, longitude: 103.949 } },
      ],
      items: [
        {
          update_timestamp: '2026-12-26T13:41:00+08:00',
          timestamp: '2026-12-26T13:30:00+08:00',
          valid_period: { start: '2026-12-26T13:30:00+08:00', end: '2026-12-26T15:30:00+08:00', text: '1.30 pm to 3.30 pm' },
          forecasts: Object.entries(forecasts).map(([area, forecast]) => ({ area, forecast })),
        },
      ],
    },
  };
}

export function dayBody(periods: { start: string; end: string; central: string; east?: string }[]) {
  return {
    code: 0,
    errorMsg: '',
    data: {
      records: [
        {
          date: '2026-12-26',
          updatedTimestamp: '2026-12-26T11:40:00+08:00',
          timestamp: '2026-12-26T11:30:00+08:00',
          general: {
            temperature: { low: 24, high: 32, unit: 'Degrees Celsius' },
            relativeHumidity: { low: 60, high: 95, unit: 'Percentage' },
            forecast: { code: 'TL', text: 'Thundery Showers' },
            validPeriod: { start: '2026-12-26T12:00:00+08:00', end: '2026-12-27T12:00:00+08:00', text: '12 PM 26 Dec to 12 PM 27 Dec' },
            wind: { speed: { low: 10, high: 20 }, direction: 'NNE' },
          },
          periods: periods.map(p => ({
            timePeriod: { start: p.start, end: p.end, text: '' },
            regions: {
              west: { code: 'PC', text: 'Partly Cloudy (Day)' },
              east: { code: 'PC', text: p.east ?? 'Partly Cloudy (Day)' },
              central: { code: 'XX', text: p.central },
              south: { code: 'PC', text: 'Partly Cloudy (Day)' },
              north: { code: 'PC', text: 'Partly Cloudy (Day)' },
            },
          })),
        },
      ],
    },
  };
}

// MacRitchie Reservoir
export const MACRITCHIE = { lat: 1.3442, lng: 103.8302 };
