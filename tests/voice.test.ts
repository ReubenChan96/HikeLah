import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

// Hikelah is a community app, not a government one: docs/voice.md says when an
// agency may be named. This reads every piece of text in the source (comments
// don't count) and fails on a name that isn't listed here with its reason.

const ROOT = path.resolve(__dirname, '..');
const AGENCY =
  /\b(NParks|National Parks|NEA|LTA|URA|STB|PUB|HDB|SLA|GovTech|Singapore Tourism Board|Land Transport Authority|government|official(?:ly)?)\b/i;

/** Text that names an agency for a reason in docs/voice.md, by file. */
const ALLOWED: Record<string, string[]> = {
  // Data credits and where the information comes from
  'app/about-me/page.tsx': [
    'come from NParks, through data.gov.sg',
    'come from LTA, through data.gov.sg',
    'come from NEA, through data.gov.sg',
    'come from the Singapore Tourism Board, through data.gov.sg',
    'product manager at GovTech', // Reuben's own job
  ],
  'components/FromTheMrt.tsx': ['Contains information from LTA MRT Station Exit'],
  'components/NearbyAttractions.tsx': ['Contains information from Tourist Attractions by the Singapore Tourism Board'],
  'components/NParksFacilities.tsx': ['Contains information from NParks Park Facilities'],
  'components/HeritageTrees.tsx': ['Contains information from NParks Heritage Trees'],
  'components/WeatherWidget.tsx': ['Source: NEA via data.gov.sg'],
  'lib/openDataSources.ts': ['NParks'], // fallback dataset name in the map credit
  // Says what Hikelah is not
  'components/Footer.tsx': ['not a government service'],
  // Who publishes an outside link or a closure notice
  'lib/usefulLinks.ts': ['NParks', 'NEA'],
  'lib/closures.ts': ['NParks: '],
  // Not shown: file names, a Google Maps style and lengths we check routes against
  'lib/pathSource.ts': ['merged-NParks-tracks.geojson'],
  'lib/mapStyle.ts': ['poi.government'],
  'lib/routes.ts': ['NParks, '],
  'lib/trailTracks.ts': ['Sla - Rail Corridor'], // a park name in the tracks file
  // The map label changes with the map key (docs/voice.md)
  'lib/trailLines.ts': ['Bike only (NParks)'],
};

function sourceFiles(dir: string): string[] {
  return readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(entry => {
    const file = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return sourceFiles(file);
    return /\.tsx?$/.test(entry.name) ? [file] : [];
  });
}

/** The strings, templates and JSX text in a file, without comments, imports or web addresses. */
export function textIn(file: string, source: string): string[] {
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node)) return;
    if (
      ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isJsxText(node) ||
      ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)
    ) {
      const text = node.text.replace(/\s+/g, ' ').trim();
      if (text && !/^https?:\/\/\S+$/.test(text)) found.push(text);
    }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS));
  return found;
}

const files = ['app', 'components', 'lib'].flatMap(sourceFiles);
const named = files.flatMap(file =>
  textIn(file, readFileSync(path.join(ROOT, file), 'utf8'))
    .filter(text => AGENCY.test(text))
    .map(text => ({ file, text })),
);

describe("Hikelah's voice (docs/voice.md)", () => {
  it('names an agency only where docs/voice.md allows it', () => {
    const stray = named.filter(({ file, text }) => !ALLOWED[file]?.some(ok => text.includes(ok)));
    expect(stray, 'Reword these, or add them to ALLOWED with a reason (docs/voice.md)').toEqual([]);
  });

  it('has no leftover entries in the allowed list', () => {
    const unused = Object.entries(ALLOWED).flatMap(([file, texts]) =>
      texts.filter(ok => !named.some(n => n.file === file && n.text.includes(ok))).map(ok => `${file}: ${ok}`),
    );
    expect(unused).toEqual([]);
  });

  it('keeps agencies out of trail metadata and trail descriptions', () => {
    const metadata = JSON.parse(readFileSync(path.join(ROOT, 'public/data/trail-metadata.json'), 'utf8')) as Record<
      string,
      { headerSubtext?: string; extraPills?: string[]; caution?: { text: string } }
    >;
    for (const [name, meta] of Object.entries(metadata)) {
      expect([name, meta.headerSubtext, meta.caution?.text, ...(meta.extraPills ?? [])].join(' ')).not.toMatch(AGENCY);
    }
    const migrations = path.join(ROOT, 'prisma/migrations');
    for (const entry of readdirSync(migrations, { withFileTypes: true }).filter(e => e.isDirectory())) {
      const sql = readFileSync(path.join(migrations, entry.name, 'migration.sql'), 'utf8').replace(/^--.*$/gm, '');
      expect(sql, entry.name).not.toMatch(AGENCY);
    }
  });

  it('reads text but not comments, imports or links', () => {
    const source = `
      import x from './NParks';
      // NParks in a comment
      export const a = 'https://www.nparks.gov.sg/visit';
      export const B = () => <p title="NEA forecast">Ask NParks{/* LTA */} about {\`the \${x} URA plan\`}</p>;
    `;
    expect(textIn('b.tsx', source).filter(t => AGENCY.test(t))).toEqual(['NEA forecast', 'Ask NParks', 'URA plan']);
  });
});
