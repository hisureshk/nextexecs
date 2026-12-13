# NextExecs

The executive academy for AI strategy, governance and organisational change. This repository is
the learning platform, **Release 1**: private company cohorts and workshops. It reuses the
architecture of the NextGens Academy platform (`hisureshk/gennxt-training`): a React app built
with esbuild, an Express server, and Supabase for sign-in and data, deployed to a Hostinger
Node.js Web App from a generated branch. The screens, words and brand are NextExecs' own.

> **Nothing is public yet.** Until counsel signs off and the name is cleared, the site runs as a
> private, non-indexed preview. See [Going public](#going-public).

## What Release 1 does

| Area | What it does |
|---|---|
| Public site | Programme home, the two formats (half-day workshop and six-week cohort, with agenda and weekly rhythm), the six-module ledger, module pages with case briefs and dated, sourced law, a role picker, and the readiness self-assessment |
| Self-assessment | 18 statements across the six themes. Answers stay in the browser; the result groups the person's own answers, suggests discussion points, a format and starting modules. No score against peers |
| Participants | Invitation-only email sign-in links; their cohorts, live-session schedule with Zoom links, attendance, lessons and readings, three-question knowledge checks, blank templates, deliverables submitted as **links to their own organisation's files**, certificates |
| Faculty console | Cohorts they teach: sessions and Zoom links (or all six weekly sessions at once), invitations by pasting rows from a spreadsheet, attendance grid, deliverable comments and acceptance, completion status, certificate issue |
| Admins | Create client organisations and cohorts, add faculty; see every cohort; audit log of staff actions |
| Certificates | Certificate of completion with a code (`NX-XXXXX-XXXXX`), a printable A4 page, and a public `/verify/<code>` page. Wording says completion, not competence; certificates can be withdrawn |

Not in Release 1 (planned for Release 2): sponsor dashboard, cohort discussion, enterprise SSO,
Zoom attendance import, AI practice coach, open-cohort checkout, HubSpot sync, insights library,
hosted lesson videos (lessons show a placeholder until recorded).

## Work email addresses

Participants are invited with their work address. Invitations to personal addresses (Gmail,
Yahoo, Outlook.com, iCloud and others listed in `content/email-policy.js`) are refused, and the
sign-in page explains why. While testing, set `ALLOW_PUBLIC_EMAILS=1` (server and build) to accept
them. The same flag turns on **self-serve sign-in for testing**: anyone who enters an email gets an
account (with no cohort until faculty add them); this also needs Supabase's **Authentication →
Sign In / Providers → Allow new users to sign up** switched on. Changing the flag needs a redeploy; people already invited keep their access, so remove
test accounts in Supabase before launch.

## Content rules, enforced in code

The business plan's legal points are checked on every pull request by `npm run check`
(`scripts/check-content.mjs`):

- every module that states law has a **law as of** date, a next-review date and sources; an
  overdue review fails the build;
- no certification, accreditation, endorsement or "benchmark" wording outside the fixed
  disclaimers in `content/legal.js` (negated teaching sentences such as "does not certify" pass);
- no statistics outside the fictional case studies.

Course content lives in `content/` (`modules.js`, `cases.js`, `programmes.js`, `assessment.js`).
Lesson text is a first draft in NextExecs' own words for faculty to review and extend.

## Access rules

`supabase/migrations/001_core.sql` holds the tables and row-level security:

- participants see their own cohorts' schedule, classmates and deliverable links, and only their
  own progress and certificates;
- faculty see only the cohorts they teach, and a participant's knowledge-check results only if
  that participant has switched on sharing;
- attendance, deliverable review and certificates go through database functions that check the
  caller and write the audit log;
- anyone can verify a certificate, which shows name, programme and dates only.

`supabase/tests/rls_test.sql` proves these rules (run with `scripts/test-db.sh` against a
throwaway Postgres; CI does this on every pull request).

## Run it locally

```bash
npm install
npm run build        # without Supabase settings this builds in demo mode
npm start            # http://localhost:3000
npm run check        # claims check
npm test             # unit and server tests (after a build)
DATABASE_URL=postgres://… scripts/test-db.sh   # database tests, throwaway database only
```

**Demo mode:** with no `SUPABASE_URL`, *Participant sign-in* offers sample people (participant,
faculty, administrator) and a sample cohort held in memory, so every screen can be reviewed
before the backend exists. Nothing is saved.

## Set up staging

1. **Supabase:** create a project (US region). Run `supabase/migrations/*.sql` in the SQL editor,
   or add the `SUPABASE_DB_URL` secret and let the workflow do it. Under **Authentication →
   URL configuration** set the Site URL to the staging address. Under **Authentication → Emails**
   use your own SMTP sender (e.g. Resend) and rewrite the invite and magic-link templates in
   NextExecs' words. Turn off public sign-ups: accounts are created only by invitation.
2. **GitHub:** add secrets `SUPABASE_URL`, `SUPABASE_ANON_KEY` (publishable key only) and optionally
   `SUPABASE_DB_URL`; variables `SITE_URL` (staging address) and `CONTACT_EMAIL`. Create a
   `staging` environment with Suresh as a required reviewer.
3. **Deploy:** run **Deploy to staging** from the Actions tab. It publishes the built bundle to
   the `staging` branch.
4. **Hostinger:** a Node.js Web App importing this repository's `staging` branch, entry file
   `server.mjs`, no build command. Server variables:

| Variable | Value |
|---|---|
| `STAGING_PASSWORD` | A password for the whole site while in preview |
| `SITE_URL` | The staging address |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Service-role key, server only (invitations and certificate verification) |
| `SITE_PUBLIC` | Leave unset until launch |
| `LEGAL_REVIEWED` | Leave unset until counsel approves the privacy notice and terms |
| `ALLOW_PUBLIC_EMAILS` | `1` only while testing (also set it as a GitHub variable for the build) |

5. **First admin:** invite yourself from the Supabase dashboard, sign in once, then run
   `update public.profiles set is_admin = true where email = 'you@…';`

## Temporary staging on Vercel

Until Hostinger is ready, the same code runs on Vercel with no changes: Vercel finds
`server.mjs`, serves its default export as one function, and serves the built `public/` folder
from its CDN. `vercel.json` sets the build command, rewrites app routes to the app shell, and adds
the security and `noindex` headers to the CDN files (tests keep it in step with `server.mjs`).

1. **Merge to `main`**, then in Vercel: **Add New → Project → Import** `hisureshk/nextexecs`.
   Framework preset *Express* (read from `vercel.json`); leave build and output settings as they are.
2. **Environment variables** (Vercel project → Settings → Environment Variables). GitHub
   secrets are not visible to Vercel, so add them here too:

| Variable | Value | Mark as Sensitive |
|---|---|---|
| `SUPABASE_URL` | Supabase project URL | no |
| `SUPABASE_ANON_KEY` | Publishable (anon) key | no |
| `SUPABASE_SERVICE_ROLE_KEY` | Service-role key (invitations, certificate checks) | **yes** |
| `SITE_URL` | `https://<project>.vercel.app` (used in invitation links) | no |
| `CONTACT_EMAIL` | Optional enquiries address | no |
| `ALLOW_PUBLIC_EMAILS` | `1` while testing, so Gmail, Yahoo and other personal addresses can be invited and sign in. Remove before real cohorts start | no |

   Leave `SITE_PUBLIC` and `LEGAL_REVIEWED` unset. `STAGING_PASSWORD` does nothing on Vercel
   (the CDN serves pages without asking Express), so use step 3 instead.
3. **Lock it:** Settings → Deployment Protection → **Vercel Authentication**, scope **All
   Deployments**. Only people with access to the Vercel team can open any URL, production included.
   Share a review link with others through a *Shareable Link* on a deployment.
4. **Supabase → Authentication → URL configuration:** add `https://<project>.vercel.app/**` to
   Redirect URLs (and set it as the Site URL while Vercel is the staging host), or sign-in and
   invitation links will be refused.
5. **Deploy**, then check `/healthz` and `/robots.txt` (should say `Disallow: /`).

When moving to Hostinger, change the Supabase Site URL and `SITE_URL` to the new address and delete
the Vercel project.

## Going public

Only after counsel signs off, the NextExecs name is cleared, and the dated legal statements are
re-checked:

1. Fill in the bracketed details in `api/_lib/site-pages.js` (privacy notice and terms) with counsel.
2. Set `LEGAL_REVIEWED=1` and `SITE_PUBLIC=1` on the server and in the build, and remove
   `STAGING_PASSWORD` and `ALLOW_PUBLIC_EMAILS`, and turn off new sign-ups in Supabase. If the site is on Vercel, also remove the `X-Robots-Tag` header from
   `vercel.json` (and its test) and turn off Deployment Protection.
3. Point the domain at the app and turn on HTTPS.

Until then robots.txt disallows everything, every response is `noindex`, and every page carries
a private-preview banner.

## Layout

| Path | What it is |
|---|---|
| `src/` | React app: `App.jsx` (shell and routes), `public.jsx`, `learner.jsx`, `faculty.jsx`, `data.js` (Supabase), `demo.js` (demo data), `brand.css` |
| `content/` | Modules, cases, formats, self-assessment, fixed legal wording |
| `server.mjs`, `api/` | Express server, `/api/invite`, `/verify/<code>`, robots.txt and legal pages |
| `supabase/` | Migrations and database tests |
| `scripts/` | Claims check, database test runner |
| `.github/workflows/` | `ci.yml` (every PR) and `deploy-staging.yml` (manual) |
