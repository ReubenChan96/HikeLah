// Keeps one GitHub issue in step with the closure check: open while something
// needs a person, closed when nothing does. GitHub emails on the first issue
// and on each comment, so a comment goes out only when there is news.
import { isOurIssue, readState, renderIssue, renderNews } from './check.mjs';

const TITLE = 'Closure notices to check';

/** Calls this repository's REST API with the workflow's own token. */
export function githubApi({ token, repo, base = 'https://api.github.com' }) {
  return async (method, path, body) => {
    const res = await fetch(`${base}/repos/${repo}${path}`, {
      method,
      headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${token}`, 'x-github-api-version': '2022-11-28' },
      body: body && JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`GitHub ${method} ${path}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
    return res.json();
  };
}

/** The issue an earlier run opened. Only the workflow's own account counts, so nobody else can plant a state. */
async function findIssue(api) {
  for (let page = 1; ; page++) {
    const issues = await api('GET', `/issues?state=all&per_page=100&page=${page}`);
    const ours = issues.find(i => !i.pull_request && i.user?.login === 'github-actions[bot]' && isOurIssue(i.body));
    if (ours || !issues.length) return ours ?? null;
  }
}

/** Runs `check` with the last run's state, then opens, updates or closes the issue. */
export async function syncIssue({ api, check }) {
  const issue = await findIssue(api);
  const result = check(readState(issue?.body));
  const fields = { title: TITLE, body: renderIssue(result) };
  const state = result.flags.length ? 'open' : 'closed';
  if (!issue) {
    const { number } = await api('POST', '/issues', fields);
    if (state === 'closed') await api('PATCH', `/issues/${number}`, { state });
    return result;
  }
  // Comment first: the update records these flags as seen, so a failed comment is tried again next run.
  if (result.newFlags.length) await api('POST', `/issues/${issue.number}/comments`, { body: renderNews(result.newFlags) });
  await api('PATCH', `/issues/${issue.number}`, { ...fields, state });
  return result;
}
