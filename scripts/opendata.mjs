// Rebuilds HikeLah's map data from data.gov.sg. Never touches the database.
//
//   npm run data:check   -> has any dataset changed since the last build?
//   npm run data:build   -> download, validate, transform, write public/data/
//
// build options:
//   --input tracks=raw.geojson --input loops=raw.geojson --input attractions=raw.geojson
//   --input exits=raw.geojson
//   --input facilities=raw.geojson --input trees=raw.geojson
//                         use local downloads
//   --summary out.md      write the pull request description
//   --allow-shrink        accept a build with far fewer lines than before
//
// The scheduled workflow (.github/workflows/opendata-refresh.yml) runs check,
// then build, and opens a pull request when the files change.
import { createHash } from 'node:crypto';
import { appendFile, readFile, writeFile } from 'node:fs/promises';
import { DATASETS, OUTPUTS } from './opendata/datasets.mjs';
import { downloadDataset, fetchMetadata } from './opendata/datagovsg.mjs';
import { trackReport } from './opendata/trackReport.mjs';
import {
  buildAttractions, buildCycling, buildExits, buildFacilities, buildLoops, buildTracks, buildTrees, diffCollections,
  diffExits, diffFacilities, diffPoints, diffTrees, summaryMarkdown, unknownStationCodes, unknownTypes,
  validateCollection,
} from './opendata/transform.mjs';

const root = new URL('../', import.meta.url);
const path = rel => new URL(rel, root);
const readJson = async rel => {
  try { return JSON.parse(await readFile(path(rel), 'utf8')); } catch { return null; }
};

// Fields a download must have before anything is built from it.
const REQUIRED = {
  tracks: ['PARK', 'TYPE'],
  loops: ['PARK', 'PCN_LOOP'],
  attractions: ['PAGETITLE'],
  exits: ['STATION_NA'],
  facilities: ['CLASS'],
  trees: ['NAME'],
  // LTA's field names aren't relied on: only the lines matter.
  cycling: [],
};

const args = process.argv.slice(2);
const command = args[0];
const option = name => {
  const values = [];
  args.forEach((a, i) => { if (a === `--${name}`) values.push(args[i + 1]); });
  return values;
};
const flag = name => args.includes(`--${name}`);

async function setOutput(name, value) {
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
}

async function check() {
  const sources = (await readJson(OUTPUTS.sources))?.datasets ?? {};
  const changed = [];
  for (const d of DATASETS) {
    const meta = await fetchMetadata(d.id);
    const known = sources[d.key]?.lastUpdatedAt ?? null;
    const isNew = meta.lastUpdatedAt !== known;
    console.log(`${d.name}: last updated ${meta.lastUpdatedAt} (built from ${known ?? 'never'})${isNew ? ' -> changed' : ''}`);
    if (isNew) changed.push(d.key);
  }
  await setOutput('changed', changed.length ? 'true' : 'false');
  await setOutput('datasets', changed.join(','));
}

async function build() {
  const inputs = Object.fromEntries(option('input').map(s => s.split('=')));
  const sources = { accessedOn: new Date().toISOString().slice(0, 10), datasets: {} };
  const raw = {};

  for (const d of DATASETS) {
    const text = inputs[d.key] ? await readFile(inputs[d.key], 'utf8') : await downloadDataset(d.id);
    raw[d.key] = JSON.parse(text);
    validateCollection(raw[d.key], {
      name: d.name,
      minFeatures: d.minFeatures,
      points: Boolean(d.points),
      required: REQUIRED[d.key],
    });
    let lastUpdatedAt = null;
    if (!inputs[d.key]) lastUpdatedAt = (await fetchMetadata(d.id)).lastUpdatedAt;
    sources.datasets[d.key] = {
      id: d.id, name: d.name, page: d.page, lastUpdatedAt,
      features: raw[d.key].features.length,
      sha256: createHash('sha256').update(text).digest('hex'),
    };
  }

  // NParks' walking and wheelchair flags, for the pull request and
  // opendata-sources.json (docs/opendata.md).
  const trackFlags = trackReport(raw.tracks.features);
  sources.datasets.tracks.report = trackFlags;
  const facilities = buildFacilities(raw.facilities);
  sources.datasets.facilities.classes = facilities.classes;
  const built = {
    tracks: buildTracks(raw.tracks, raw.loops),
    loops: buildLoops(raw.loops),
    attractions: buildAttractions(raw.attractions),
    exits: buildExits(raw.exits),
    facilities: facilities.collection,
    trees: buildTrees(raw.trees),
    cycling: buildCycling(raw.cycling),
  };
  const diffs = {
    'NParks tracks': diffCollections(await readJson(OUTPUTS.tracks), built.tracks, p => `${p.park || '(unnamed)'} (${p.type})`),
    'Park connector loops': diffCollections(await readJson(OUTPUTS.loops), built.loops, p => `${p.loop}: ${p.park}`),
    'Tourist attractions': diffPoints(await readJson(OUTPUTS.attractions), built.attractions),
    'MRT exits': diffExits(await readJson(OUTPUTS.exits), built.exits),
    'Park facilities': diffFacilities(await readJson(OUTPUTS.facilities), built.facilities),
    'Heritage trees': diffTrees(await readJson(OUTPUTS.trees), built.trees),
    'Cycling paths': diffCollections(await readJson(OUTPUTS.cycling), built.cycling, p => `${p.kind || '(unnamed)'} (${p.agency || 'no agency'})`),
  };

  for (const [label, d] of Object.entries(diffs)) {
    if (d.linesBefore && d.linesAfter < d.linesBefore * 0.8 && !flag('allow-shrink')) {
      throw new Error(`${label}: ${d.linesAfter} lines, down from ${d.linesBefore}. Check the source, then rerun with --allow-shrink.`);
    }
  }
  const warnings = [
    ...unknownTypes(built.tracks).map(t =>
      `New track type "${t}" has no colour in lib/trailLines.ts, so it shows grey on the map.`),
    ...unknownStationCodes(built.exits).map(s =>
      `LTA names a station only by its code, "${s}". Add its name to STATION_CODES in scripts/opendata/transform.mjs.`),
  ];

  for (const key of ['tracks', 'loops', 'attractions', 'exits', 'facilities', 'trees', 'cycling']) {
    await writeFile(path(OUTPUTS[key]), JSON.stringify(built[key]));
  }
  await writeFile(path(OUTPUTS.sources), `${JSON.stringify(sources, null, 2)}\n`);

  const summary = summaryMarkdown({
    sources: Object.values(sources.datasets), diffs, warnings, trackFlags, facilityClasses: facilities.classes,
  });
  for (const s of option('summary')) await writeFile(s, `${summary}\n`);
  console.log(summary);
}

if (command === 'check') await check();
else if (command === 'build') await build();
else {
  console.error('Usage: node scripts/opendata.mjs check | build [--input key=file] [--summary file] [--allow-shrink]');
  process.exit(1);
}
