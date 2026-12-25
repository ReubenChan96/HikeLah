// Thin client for the two data.gov.sg APIs the pipeline needs.
// Docs: https://guide.data.gov.sg/developer-guide/dataset-apis
// Behind a proxy, run node with NODE_USE_ENV_PROXY=1.
// An optional API key (secret DATA_GOV_SG_API_KEY) raises the rate limit.

const META = 'https://api-production.data.gov.sg/v2/public/api/datasets';
const OPEN = 'https://api-open.data.gov.sg/v1/public/api/datasets';

const headers = () =>
  process.env.DATA_GOV_SG_API_KEY ? { 'x-api-key': process.env.DATA_GOV_SG_API_KEY } : {};

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function getJson(url, tries = 4) {
  for (let i = 1; ; i++) {
    const res = await fetch(url, { headers: headers() });
    // Without a key data.gov.sg allows about 5 requests a minute.
    if (res.status === 429 && i < tries) { await sleep(15_000 * i); continue; }
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
    return res.json();
  }
}

/** The dataset's metadata; lastUpdatedAt is what tells us it changed. */
export async function fetchMetadata(id) {
  const body = await getJson(`${META}/${id}/metadata`);
  if (!body.data?.datasetId) throw new Error(`No metadata for ${id}: ${JSON.stringify(body).slice(0, 200)}`);
  return body.data;
}

/** Downloads a GeoJSON dataset and returns its text. */
export async function downloadDataset(id) {
  for (let i = 1; i <= 5; i++) {
    const body = await getJson(`${OPEN}/${id}/poll-download`);
    if (body.data?.url) {
      const res = await fetch(body.data.url);
      if (!res.ok) throw new Error(`Download of ${id} failed: HTTP ${res.status}`);
      return res.text();
    }
    await sleep(5_000 * i);
  }
  throw new Error(`No download link for ${id}`);
}
