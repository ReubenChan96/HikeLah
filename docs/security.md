# Security

What protects Hikelah, what checks it automatically, and what is left for a person.

## Automated checks (`.github/workflows/security.yml`)

| Check | When | What it finds |
| --- | --- | --- |
| `npm audit` | Every PR and push to main | Packages with known high or critical vulnerabilities |
| CodeQL (`security-extended`) | Every PR, push to main, weekly | Risky code: injection, unsafe redirects, XSS, workflow misuse. Results: Security > Code scanning |
| OWASP ZAP baseline | Weekly (Mon 3 am SGT) and on demand | Missing or weak security headers, cookie flags, information leaks on the live site. Report: the run's `zap-report` artifact |
| GitGuardian | Every PR (GitHub app) | Keys and passwords committed by mistake |
| Dependabot (`.github/dependabot.yml`) | Weekly | Outdated packages, as PRs |

ZAP runs against production because preview deployments sit behind Vercel's
login. The baseline scan is passive: it reads pages and responses and sends no
attacks, so it is safe to run on the live site. Warnings are tuned in
`.zap/rules.tsv` (`WARN` reports without failing, `IGNORE` skips).

## What a pen test adds

These scans are the automated part of a penetration test. A real pen test is a
person trying to break in by hand: chaining small issues, abusing business
logic, testing what the scanners can't reason about. Hikelah has no accounts,
payments or user data, so its main risks are:

- **API abuse:** `/api/weather` and the static map APIs are public. Weather
  answers are cached 5 minutes per point and NEA calls are cached site-wide, so
  floods cost Vercel function time, not the data.gov.sg quota. A Vercel
  Firewall rate-limit rule on `/api/` is the next layer (a person sets it in
  the Vercel dashboard).
- **Database exposure:** RLS is on; the anon key can only read trails
  (docs/database.md).
- **Third-party scripts:** Google Maps, PostHog (proxied through `/ingest`)
  and Font Awesome's CSS. The CSP in `next.config.ts` allows only these.

## Known gaps

- The CSP allows `'unsafe-inline'` scripts. Removing it needs nonces in the
  Next.js middleware; worth doing before anything handles user input.
- Font Awesome loads from cdnjs without Subresource Integrity. Replacing it
  with inline SVG icons would remove the dependency.
- Previews aren't scanned by ZAP (they need Vercel's login).
