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
accounts use the Mobile API.
Both APIs share one PostgreSQL database. The spec for every screen is the TAM development brief and
the dashboard prototype.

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

### Next modules (brief §4)

Properties and units · Clients, leases and payments · Employees and targets · Inquiries & leads and
Viewing requests (stage, owner, notes on `property_requests`) · Website content editors (draft,
publish, history) · Chat support · Visitor statistics (cookieless) · Client portal · Add as a client ·
Per-person permission overrides.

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
- Overview: website accounts, activity, errors, sign-ups chart, recent changes
- Website accounts: search, filters, groups, CSV export, edit, suspend / deactivate, an account page with
  sign-ins, sessions, activity and accepted terms
- Legal pages (Terms / Privacy, versioned, "accept again")
- Admins, Roles (Super Admin, Admin, Employee, Editor, Client), Permissions (matrix), Settings
- Super admin: Maintenance mode, Background jobs
- System: Audit log (who changed what, before / after), Error logs (API errors, slow requests)
- English and Arabic (right-to-left), light / dark mode, searchable dropdowns, CSV exports

**Mobile API (website accounts)**
- Sign-up and sign-in with email + password, forgot password, delete account
- Refresh tokens (rotation, reuse detection), profile, legal acceptance, maintenance mode
- Answers in English or Arabic (`Accept-Language`)

**Both APIs**: one response envelope, rate limits, an error log with slow requests, Swagger at
`/api/docs` (outside production), the audit trail, security headers and end-to-end tests.

## Next

The base is done (Phase 0). Then, one phase at a time, each checked before the next
([BUILD-PLAN.md](BUILD-PLAN.md)):

1. **Phase 1:** bring over what the old project (`C:UsersDelldevOLD	am-real-estate`) already has:
   the website (16th draft), website accounts at `/api/v1/website/...`, their migrations and seeds, the
   dashboard's Properties, Website listings and Website accounts pages, and the nginx route for
   `tam.com.qa/api/v1/`.
2. **Phase 2:** the prototype's look (colours, fonts, shell, components, sign-in page, menu).
3. **Phase 3:** the prototype's pages, in order of value.

Website accounts: sign-up with name, email, phone, password (8+) and consent, no verification code;
8 wrong passwords lock sign-in for 10 minutes; "Keep me signed in" lasts 30 days; the website calls the
Mobile API at tam.com.qa/api/ with an httpOnly cookie. Clients sign in later to the dashboard's client
portal (Client role). Background: the TAM development brief
(`C:UsersDelldevOLD	am-real-estatedocumentsTAM-Real-Estate-Development-Brief.docx`).

## Run it locally (PowerShell)

Needs Node.js 20.9+ and PostgreSQL 14+. On this computer the tables live in the `app` schema of the
`tam_real_estate` database (`DATABASE_URL` ends in `?options=-c%20search_path%3Dapp`).

```powershell
npm install
Copy-Item website\.env.example website\.env.local
Copy-Item dashboard\.env.example dashboard\.env.local
Copy-Item dashboard-api\.env.example dashboard-api\.env.local
Copy-Item mobile-api\.env.example mobile-api\.env.local
# set JWT_SECRET in both API files (two different values) and check DATABASE_URL

npm run db:migrate
npm run db:seed        # prints the super admin's password once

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
