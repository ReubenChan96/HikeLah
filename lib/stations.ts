// Station codes and line colours, for the station tags beside a trail's start
// (lib/trailStarts.ts). Codes are the ones on LTA's system map (read 28 Dec
// 2026). A colour never stands alone: components/StationTag.tsx always shows
// the code and the name with it.

export interface TrainLine {
  name: string;
  colour: string;
  /** What to write on the colour. tests/stations.test.ts checks it can be read. */
  text: string;
}

const WHITE = '#FFFFFF';
const INK = '#1F2A14'; // Tailwind `ink`

const LRT: TrainLine = { name: 'LRT', colour: '#5F6B70', text: WHITE };

/** By the letters a station code starts with. */
export const LINES: Record<string, TrainLine> = {
  NS: { name: 'North South Line', colour: '#D42E12', text: WHITE },
  EW: { name: 'East West Line', colour: '#00853D', text: WHITE },
  NE: { name: 'North East Line', colour: '#9900AA', text: WHITE },
  CC: { name: 'Circle Line', colour: '#FA9E0D', text: INK },
  DT: { name: 'Downtown Line', colour: '#005EC4', text: WHITE },
  TE: { name: 'Thomson-East Coast Line', colour: '#9D5B25', text: WHITE },
  BP: LRT,
  PE: LRT,
};

/** Every station a trail's start uses, with its codes. */
export const STATION_CODES = {
  'Bangkit LRT': ['BP9'],
  Bayshore: ['TE29'],
  'Beauty World': ['DT5'],
  'Bedok Reservoir': ['DT30'],
  'Bedok South': ['TE30'],
  Bishan: ['NS17', 'CC15'],
  'Botanic Gardens': ['CC19', 'DT9'],
  'Bright Hill': ['TE7'],
  'Bukit Batok': ['NS2'],
  'Bukit Gombak': ['NS3'],
  Caldecott: ['CC17', 'TE9'],
  'Chinese Garden': ['EW25'],
  'Fort Canning': ['DT20'],
  HarbourFront: ['NE1', 'CC29'],
  Hillview: ['DT3'],
  'Kadaloor LRT': ['PE5'],
  'Kent Ridge': ['CC24'],
  'King Albert Park': ['DT6'],
  Kranji: ['NS7'],
  'Labrador Park': ['CC27'],
  'Pasir Panjang': ['CC26'],
  'Pasir Ris': ['EW1'],
  'Punggol Coast': ['NE18'],
  Tampines: ['EW2', 'DT32'],
  'Tanjong Rhu': ['TE23'],
  Woodleigh: ['NE11'],
} as const satisfies Record<string, readonly string[]>;

export type StationName = keyof typeof STATION_CODES;

export function lineOf(code: string): TrainLine {
  return LINES[code.replace(/\d+$/, '')];
}

/** "NE18 Punggol Coast", for the map, where a tag is plain text. */
export function stationLabel(station: StationName): string {
  return `${STATION_CODES[station].join(' ')} ${station}`;
}
