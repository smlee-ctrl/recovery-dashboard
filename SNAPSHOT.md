# Live production snapshot (2026-12-28)

This branch starts from the files served by https://www.myohealth.live on 28 Dec 2026, not from the older GitHub `main` tree.

## What was copied

- `/` → `waitlist.html`
- `/app` and `/app.html` → `app.html` (sha256 prefix `dacf83791b223a40`, 1,956,088 bytes)
- `/src/*`, `/assets/*`, `/models/*`, `/data/starter.json`
- `config.js`, `manifest.webmanifest`, `privacy.html`, `terms.html`, `accessibility.html`, `prd.html`, `robots.txt`, `sitemap.xml`
- Response headers observed on the live site, written into `vercel.json` (CSP, frame options, referrer policy, permissions policy, COOP, asset cache)

`/index.html` on production redirects to `/app`. That redirect is in `vercel.json`.

## What could not be recovered

- Serverless function source. `GET /api/coach` and `GET /api/pose` exist (POST-only). Their source is not served. The previous repo copies of `api/coach.js`, `api/pose.js`, and `api/_guard.js` are kept and may lag production.
- Server environment variables (Anthropic key, Google integration secrets, Supabase service role).
- The production build script. `build.sh` is not served. `app.html` is the assembled page the browser runs.
- Vercel project settings beyond the response headers above (SSO on `*.vercel.app`, domains, function region).

## Source mismatch already present on production

The browser runs the scripts inlined in `app.html`. Several files under `/src/` are also public, and some of those files do not match the inlined copy (`src/app.js`, `src/body.html`, `src/you.js`, `src/onboard.js`, and others). Both copies were saved as served. Feature work has to change `app.html`, because that is what `/app` executes.

## Repo-only files kept

API handlers, Supabase migrations, tests, license notes, and `Myo training week.ics` were kept. They are not part of the live page. Stale dashboard React sources and the old assembled `index.html` were removed so a deploy of this branch does not publish files production currently does not serve.
