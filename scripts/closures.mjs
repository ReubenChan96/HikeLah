// Are Hikelah's closure notices still right? See docs/closures.md.
//
//   npm run closures:check              -> read the pages and print what needs a look
//   npm run closures:check -- --issue   -> the same, and keep the GitHub issue up to date
//
// .github/workflows/closure-check.yml runs it with --issue every Monday.
// Node reads lib/closures.ts directly (.nvmrc), so this needs no npm install.
import { appendFile } from 'node:fs/promises';
import { CLOSURES, singaporeDate } from '../lib/closures.ts';
import { checkClosures, pagesToRead, renderIssue } from './closures/check.mjs';
import { githubApi, syncIssue } from './closures/issue.mjs';
import { readPage } from './closures/pages.mjs';

const pages = pagesToRead(CLOSURES);
const readings = {};
// Three at a time: gentle on NParks, and done in minutes even if every page hangs.
for (let i = 0; i < pages.length; i += 3) {
  await Promise.all(pages.slice(i, i + 3).map(async ({ url }) => { readings[url] = await readPage(url); }));
}
for (const { url } of pages) {
  const reading = readings[url];
  console.log(`${url}: ${reading.error ?? (reading.file ? `file ${reading.lines[0]}` : `${reading.lines.length} lines about closures`)}`);
  if (!reading.file) for (const line of reading.lines ?? []) console.log(`    ${line}`);
}

const check = state => checkClosures({ pages, closures: CLOSURES, readings, state, today: singaporeDate() });
let result;
if (process.argv.includes('--issue')) {
  const { GITHUB_TOKEN: token, GITHUB_REPOSITORY: repo, GITHUB_API_URL: base } = process.env;
  if (!token || !repo) throw new Error('--issue needs GITHUB_TOKEN and GITHUB_REPOSITORY');
  result = await syncIssue({ api: githubApi({ token, repo, base }), check });
} else {
  result = check(null);
}

const report = renderIssue(result);
console.log(`\n${report}`);
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, `${report}\n`);
if (process.env.GITHUB_ACTIONS && result.pagesRead < result.pageCount) {
  console.log(`::warning::Read ${result.pagesRead} of ${result.pageCount} closure pages. The rest need checking by hand.`);
}
