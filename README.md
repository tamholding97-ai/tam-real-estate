# TAM Real Estate

The TAM Real Estate website (tam.com.qa) and the staff dashboard: inquiries, live chat, website accounts,
properties and website content. The dashboard follows the updated prototype in
[prototype/dashboard/](prototype/dashboard/); [BUILD-PLAN.md](BUILD-PLAN.md) is the order of work.

Made from the project base with [project.yaml](project.yaml).

```
website/         Next.js public website (pages, contact form, WhatsApp, map)          :3011
dashboard/       Next.js staff dashboard (English / Arabic, light / dark)              :3010
dashboard-api/   API for the dashboard: staff, roles, settings, website accounts      :4010
mobile-api/      API for website accounts: sign-up, sign-in, profile (tam.com.qa/api/) :4110
database/        PostgreSQL migrations, seeds and the migration runner
documents/       the Company Profile files (private, git-ignored)
deploy/          Hostinger VPS: setup, nginx, PM2, deploy script and guide
prototype/       The dashboard prototype: the spec for every dashboard screen
```

Both APIs share one PostgreSQL database. The dashboard talks only to the Dashboard API; the website's
accounts use the Mobile API. The spec for every screen is the TAM development brief and the dashboard
prototype.

## TAM: website accounts (added to the base)

Visitors create a free account on tam.com.qa to request viewings and send enquiries (brief §3). In
the base these are "members"; the dashboard calls them **Website accounts**.

- **Mobile API, `/api/v1/website/...`** (`mobile-api/src/modules/website/`): create account (name,
  email, phone, password 8+, consent; no code), sign in (8 wrong passwords lock it for 10 minutes),
  sign out, me, My requests, request a viewing (today or later, morning / afternoon / evening),
  send an enquiry, Company Profile documents and downloads (name, email, phone; no account needed).
  New requests and downloads are emailed to `LEADS_EMAIL_TO` (info@tam.com.qa).
- **Sign-in is an httpOnly cookie** (`tam_session`, 30 days with "Keep me signed in"), stored hashed in
  `member_sessions`. Requests that change something must come from `WEBSITE_ORIGINS` (CSRF). The app's
  bearer tokens still work, should TAM get a phone app.
- **The website calls `/api/v1/website/...` on its own address**: nginx sends `/api/v1/` to port 4110
  on the server; in development `WEBSITE_API_URL=http://localhost:4110` in `website/.env.local` does
  the same. `website/src/lib/account-api.js` has every call ready for the pages.
- **Dashboard → Website accounts**: list with requests count and a Locked badge; a page per account
  with its requests and downloads; **Unlock** and **Set new password** (the website's "Forgot
  password?" sends visitors to the team).
- **Database**: `002_website_accounts` (members.source `website`, consent, lockout; `property_requests`,
  `website_documents`, `document_requests`); seeds `003_project_roles` (Employee, Editor, Client) and
  `004_website_accounts`.
- **Tests**: `mobile-api/tests/website.e2e.test.mjs`.

What comes next is in [BUILD-PLAN.md](BUILD-PLAN.md).

## What's included

**Website**
- The 16th draft's design and texts, in English and Arabic (right-to-left), built ahead of time:
  Home (About, Services, Contact sections), Our Project, Properties (all / for rent / for sale) with
  search and filters, a page per property, Blog and articles, Company Profile and its downloads, Account
- Texts in `website/src/content/text.js`, properties in `listings.js`, photos in `public/img/` (the
  dashboard's Website content editors take these over)
- Accounts, viewing requests, enquiries and downloads through the Website API; the contact form opens
  WhatsApp or email with the message filled in (nothing is sent by the website itself)
- SEO: titles, sharing previews, both languages linked, sitemap.xml, robots.txt

**Dashboard**
- Sign-in, forgot / reset password, invites, change password, two-step verification (authenticator app,
  backup codes; can be required for every admin)
- Overview: requests awaiting a first reply, upcoming viewings, client accounts, downloads; requests per day,
  where requests stand, needs a reply, the viewing schedule, requests by property, latest sign-ups
- Inquiries: status tabs with counts, search, filters (type, property, assigned), CSV; the drawer with the client,
  property, a reply ready for WhatsApp or email in the client's language, assignment, notes, history, and
  contacted → book a viewing → close (with an outcome) → reopen; delete; the "new" count in the menu
- Clients (website accounts): figures, views (all, active, locked, disabled), search, sort, CSV; a drawer with
  contact, account, website language and requests, and edit, new password, unlock, disable / enable, delete;
  the full account page (requests, downloads, sign-ins, notifications) behind it
- Properties (projects and units) and Website listings: the website's cards with filters, show / hide,
  duplicate, delete and the "Recommended" order; the editor with a live card preview in English and Arabic and
  the checklist a listing needs before it can show on the website
- Company Profiles: the website's documents (cover, title, short name, description, PDF / Word / text file
  checked by its contents, pages and size, on / off, replace, order, delete) and who downloaded them, with a
  drawer per person and CSV
- Blog: articles in English and Arabic (title, summary, body with headings and a preview, category, read time,
  cover, one featured, shown or hidden)
- Website sections: General Settings, About the Group, Contact & Working Hours (with the text written from the
  table), Link Control; Group Companies, Fields of Work, Partners in Success, Photos and Videos (cards with show /
  hide, order, edit, delete and the heading text); every save checked by the API and kept in the history
- Saved Gallery: every photo, video link and document the website uses, with where each one is used; upload,
  replace everywhere, delete once unused; "Choose from Saved Gallery" wherever a picture is picked
- Drop-down lists: property types, locations, amenities, viewing times, interests, article categories, sectors,
  partner types, albums and outcomes, each with English and Arabic labels, on / off and how often it's used
- Legal pages (Terms / Privacy, versioned, "accept again")
- Admin team: people (Arabic name, job title, phone; edit, new password, suspend, remove), Roles (Super Admin,
  Admin, Employee, Editor, Client) and Permissions (a matrix in the prototype's areas, export and drop-down lists
  included) as tabs of one page; Settings
- Super admin: Maintenance mode, Background jobs
- Activity log: who did what and when, in the prototype's areas (inquiries, clients, properties, content…), with
  search, area and person filters and each change's before / after
- System: Error logs (API errors, slow requests)
- English and Arabic (right-to-left), light / dark mode, searchable dropdowns, CSV exports

**Mobile API (website accounts)**
- Sign-up and sign-in with email + password, forgot password, delete account
- Refresh tokens (rotation, reuse detection), profile, legal acceptance, maintenance mode
- Answers in English or Arabic (`Accept-Language`)

**Both APIs**: one response envelope, rate limits, an error log with slow requests, Swagger at
`/api/docs` (outside production), the audit trail, security headers and end-to-end tests.

## Next

One phase at a time, each checked before the next ([BUILD-PLAN.md](BUILD-PLAN.md)):

- **Phase 0** (the base) and **Phase 1** (what the old project, `C:\Users\Dell\dev\OLD\tam-real-estate`,
  already had: the 16th-draft website, website accounts, Properties and Website listings) are done.
- **Phase 2** (the prototype's look: colours, fonts, shell, components, sign-in page, menu) is done.
- **Phase 3:** the prototype's pages, in order of value. Done: Overview, Inquiries, Clients, Properties, Company Profiles, Blog, Website sections, Saved Gallery, Drop-down lists, Admin team, Activity log, My account (Live chat dropped for now).

Clients sign in later to the dashboard's client portal (Client role). Background: the TAM development
brief (`documents/TAM-Real-Estate-Development-Brief.docx`, not in git).

## Run it locally (PowerShell)

Needs Node.js 20.9+ and PostgreSQL 14+. On this computer the tables live in the `app` schema of the
`tam_real_estate` database (`DATABASE_URL` ends in `?options=-c%20search_path%3Dapp`).

```powershell
npm install
Copy-Item website\.env.example website\.env.local
Copy-Item dashboard\.env.example dashboard\.env.local
Copy-Item dashboard-api\.env.example dashboard-api\.env.local
Copy-Item mobile-api\.env.example mobile-api\.env.local
# set JWT_SECRET in both API files (two different values) and check DATABASE_URL;
# website: WEBSITE_API_URL=http://localhost:4110; the same REVALIDATE_SECRET in website and dashboard-api
# copy the Company Profile files into documents/ (not in git)

npm run db:migrate
npm run db:seed        # prints the super admin's password once
npm run db:seed:demo   # optional: sample units, accounts, requests and downloads

npm run dev:website    # http://localhost:3011
npm run dev:api        # http://localhost:4010  (Swagger: /api/docs)
npm run dev:mobile     # http://localhost:4110  (Swagger: /api/docs)
npm run dev:dashboard  # http://localhost:3010
```

Sign in at http://localhost:3010 with `SEED_SUPER_ADMIN_EMAIL` and the printed password.

## Commands

| Command | |
| --- | --- |
| `npm run check` | Website and dashboard lint, both APIs' type checks (`npm run check -- --build` also builds) |
| `npm run test:api` / `npm run test:mobile` | End-to-end tests against a running API (how: the top of each test file) |
| `npm run db:migrate` / `db:rollback` / `db:status` | Database migrations |
| `npm run db:seed` | Roles, permissions, settings and the first admin (safe to run again) |
| `npm run build:website` / `build:dashboard` / `build:api` / `build:mobile` | Production builds |

GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs the checks and both test
suites on every push.

## Adding a feature

1. **Database:** a new numbered migration folder in `database/migrations/` (`up.sql` and `down.sql`).
2. **API:** a module in `<api>/src/modules/<feature>/` (zod validation, the SQL, handlers wrapped in
   `route(...)` with their `permission`) and its `route.ts` under `src/app/api/v1/`. Record admins'
   changes with `audit(...)`. Add the endpoint to the API's `src/docs/openapi.ts`.
3. **Permissions:** add the key in `database/seeds/001_roles_permissions.sql`.
4. **Dashboard:** a service in `src/services/`, hooks and components in `src/features/<feature>/`, a page
   in `src/app/[locale]/(dashboard)/`, the menu item in `src/components/layout/nav-items.js`, texts in
   `messages/en.json` and `messages/ar.json`.
5. **Tests:** a few cases in the API's `tests/api.e2e.test.mjs`.

Details per app: [dashboard](dashboard/README.md), [dashboard-api](dashboard-api/README.md),
[mobile-api](mobile-api/README.md), [database](database/README.md).

## Deploying

[deploy/hostinger/README.md](deploy/hostinger/README.md): one VPS with nginx, HTTPS, PM2 and PostgreSQL;
`deploy.sh` backs up the database, migrates, builds and restarts.
