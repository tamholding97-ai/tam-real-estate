# TAM Real Estate v2: build plan

The dashboard is built from the updated prototype in `prototype/dashboard/`. Open its `index.html` (English) or
`ar.html` (Arabic) to see it, and read `prototype/dashboard/CLAUDE.md` for where each page is. The prototype is the
spec for layout, fields, statuses, wording and look. Its code is not reused as-is: every screen is rebuilt in
`dashboard/` with the base's components, backed by the API and PostgreSQL.

**How to work through it.** Do one phase, or one page in phase 3, at a time. For each module, follow the base's
"Adding a feature" steps in README.md: migration → API module (permission, `audit(...)`, OpenAPI) → permission key
in `database/seeds/001_roles_permissions.sql` → dashboard service, hooks, components, page, menu item, texts in
`messages/en.json` and `ar.json` → API tests. Then run `npm run check` and the tests, try the page in English and
Arabic, light and dark, on a phone width, and commit to `dev`. Read only the prototype files for the page you're
building.

## Phase 0: the base (done by /new-project)
Sign-in, two-step verification, invites, admins, roles, permissions, settings, audit log, error logs, background
jobs, website accounts ("members"), the website, and the Hostinger deploy files.

## Phase 1: bring over what tam-real-estate already has (done)
`C:\Users\Dell\dev\OLD\tam-real-estate` was made from the same base. Everything the TAM work added since then is in
its history after its first commit (`cf3a869`, "made from Project Base"). Pull it first, then list the changes:

```powershell
git -C C:\Users\Dell\dev\OLD\tam-real-estate pull
git -C C:\Users\Dell\dev\OLD\tam-real-estate diff --stat cf3a869 dev
```

Bring each part over, keeping this project's package names, ports and `.env.local` secrets:
- **Website:** the 16th draft in English and Arabic (`website/src`, `messages`, `public`): Home, Our Project,
  Properties, a page per property, Blog, Company Profile, Account.
- **Website accounts:** the mobile API's `src/modules/website/` and its routes, plus the auth and profile changes
  that go with them, and `tests/website.e2e.test.mjs`.
- **Database:** migrations `002_website_accounts` and `003_properties`, seeds `004_website_accounts`,
  `005_properties` and `demo/001_units`. The generator already made the roles seed from `dashboard.roles`.
- **Dashboard and dashboard API:** Properties, Website listings and Website accounts (requests count, Locked badge,
  Unlock, Set new password).
- **Deploy:** the nginx route that sends `tam.com.qa/api/v1/` to the mobile API.

## Phase 2: the new look (done)
Restyle the dashboard before adding pages, so every new page is built in the new look from the start.
- **Colours:** move the tokens from `prototype/dashboard/css/theme.css` into `dashboard/src/styles/globals.css`, for
  both light and dark: the ice background, white panels, the navy side menu, navy `#094A6A`, teal `#12B4C9`, lines and
  shadows.
- **Fonts:** Jost and Marcellus for English, IBM Plex Sans Arabic and Reem Kufi for Arabic, loaded with `next/font`.
- **Shell:** the navy side menu with the TAM mark and the prototype's groups (Website · Content · Library · Admin),
  with badges for new inquiries and waiting chats; the top bar with search, notifications, theme and account
  (`js/shell.js`, `css/base.css`).
- **Components:** buttons (including the gradient sweep), fields, side-by-side English/Arabic fields, pills,
  avatars, cards, KPI tiles, tables that turn into cards on phones, the drawer, dialogs and toasts
  (`css/components.css`, `css/responsive.css`).
- **Sign-in page:** the prototype's layout (`js/sign-in.js`), without the demo accounts.
- **Menu:** `nav-items.js` in the prototype's order, with each item's permission. Pages not built yet use
  `components/layout/coming-soon.js`.

## Phase 3: the pages, in order of value
The prototype file for each page is in brackets. The data each page needs is shown by the sample records in
`js/sample-data.js` (`seedDB`).

1. **Overview** (`pages/overview.js`), done: KPI tiles, requests per day, where requests stand, needs a reply,
   the viewing schedule, requests by property and the latest sign-ups. Migration `004_inquiries` gave requests the
   prototype's stages (new → contacted → scheduled → closed with an outcome) and the booked viewing's fields;
   `db:seed:demo` adds sample accounts, requests and downloads. Chats join "Needs a reply" with Live chat (6); the
   office's closed day (Friday) comes from Contact & Working Hours (8).
2. **Inquiries and the inquiry drawer** (`pages/inquiries.js`), done. Notes and history in `005_inquiry_activity`
   (a trigger starts each request's history), permissions `inquiries.view / manage / delete` (seed `006_inquiries`),
   the side drawer in `components/ui/drawer.js`, reply templates in `features/inquiries/reply-templates.js`:
   - Status new → contacted → scheduled → closed (with an outcome).
   - Assignee, viewing schedule (date, time slot, time, with whom), notes, history and CSV export.
   - The "new" count in the menu.
   - Data: build on `property_requests` (the website already creates them). Stages, schedule and outcome are in
     (`004_inquiries`); add notes and history.
3. **Clients** (`pages/clients.js`), done: Phase 1's Website accounts in the prototype's layout and drawer: the
   stat line, views (all, active, locked, disabled), search, sort, CSV; the drawer with contact, account, requests,
   edit, new password, unlock, disable / enable and delete (`members.delete`; the requests stay). Migration
   `006_client_language` stores the website language each account signed up in. The base's full client page
   (sign-ins, downloads, devices) stays at `/members/<id>`, linked from the drawer.
4. **Properties and the listing editor** (`pages/properties.js`), done: the website's cards with filters (all, rent,
   sale, hidden), show / hide, duplicate, delete and the order view; the editor in the prototype's sections with the
   card preview in English and Arabic and the checklist (the API refuses to show an incomplete listing):
   - Match the prototype's fields: types, location, beds, units, amenities, features, prices, visibility, order and
     duplicate.
   - Add the website card preview.
5. **Company Profiles** (`pages/company-profiles.js`), done (migration `007_company_profiles`; the dashboard API writes
   the files into DOCUMENTS_DIR, which the Mobile API sends them from). The section text above the documents comes
   with the website sections in 8:
   - Documents: title, short name, description, type, size, pages, file, cover, on/off and replace.
   - Who downloaded them, with export.
   - Data: `website_documents` and `document_requests` already exist.
6. **Live chat** (`pages/chat.js`), built last, after 13:
   - Website visitors and the team: waiting, active and closed chats, assign, quick replies, and turning a chat
     into an inquiry.
   - Chat settings: on/off, working hours only, welcome and offline messages.
   - Needs a chat box on the website and live updates (Server-Sent Events or WebSocket on the VPS, plus its nginx
     settings).
7. **Blog** (`pages/blog.js`), done: migration `008_articles`, seed `007_articles` (the website's three articles; the
   categories are fixed until the drop-down lists in 10). The website reads them from Phase 4: articles, the editor, cover, featured, draft or published, preview, and categories
   from the drop-down lists.
8. **Website sections** (`website-forms.js`, `pages/website-sections.js`), done: migration `009_site_content` (sections as
   JSON documents with a history of saves, and list items), seed `008_site_content`; the form engine and list engine
   in `dashboard/src/features/site-content`; the Company Profile heading on its page. Sectors, partner types and
   albums are fixed until 10:
   - One shared engine for settings-style forms and list pages, as in the prototype.
   - Pages: General Settings (name, tagline, logos, hero, stats, SEO, default language, notification email,
     maintenance message), About the Group, Contact & Working Hours, Link Control (menu, footer, social, links
     page), Group Companies, Fields of Work, Partners in Success, and Photos and Videos.
   - Data: published content per section, with a draft and history, plus tables for the lists.
9. **Saved Gallery** (`pages/saved-gallery.js`), done: migration `010_media`, seed `009_media` (the website's own
   photos); every picture uploaded for the website and every video link on Photos and Videos is added to it. Where
   each one is used is worked out from the addresses the places keep (`dashboard-api/src/modules/media/usage.ts`):
   - Photos, video links and the Company Profiles documents (as files), with where each one is used, size and
     dimensions; filters, search and sort; a drawer to edit a photo's description or a video's title, link and cover.
   - Upload (resized to WebP), replace (every place showing the photo gets the new one), and delete only when
     unused (never the website's own photos).
   - "Choose from Saved Gallery" in every picture field, the article and document covers, the listing photos, and
     Photos and Videos ("Add photos", and a video from the gallery).
10. **Drop-down lists** (`lists.js`), done: migration `011_lists` (the request columns' fixed sets became a format
    check), seed `010_lists`, API `/api/v1/lists` (`dashboard-api/src/modules/lists`):
    - Property types, locations, amenities, viewing times, interests, blog categories, sectors, partner types,
      albums and outcomes.
    - Each item has a code, English, Arabic and on/off, with how often it's used; a used choice can only be
      turned off. A new choice's code comes from its English label.
    - The dashboard's forms and labels read them (listings, articles, Group Companies, Partners, Photos and
      Videos, inquiries, overview); the APIs check every code against them, including the website's viewing
      time. The website's own filters and contact form read them from Phase 4.
11. **Admin team** (`pages/admin-team.js`), done: migration `012_admin_team`, seed `011_admin_team`:
    - One page with People, Roles and Permissions tabs (/admins, /admins/roles, /admins/permissions; the old
      addresses redirect). People: the prototype's table and drawer (contact, account, open requests; edit,
      new password, turn off two-step, resend invite, suspend, remove).
    - An admin's Arabic name, job title in both languages and phone. Removing keeps them hidden (history keeps
      the name), frees their address and unassigns their open requests; never yourself or the last Super Admin.
    - The prototype's permission areas (`PERMS` in `js/core.js`): inquiries, clients, properties, content (the
      Saved Gallery included), export (new `data.export`, needed for every CSV), delete, lists (new
      `lists.manage`), settings, team and activity log. Chat's permission comes with Live chat (6).
12. **Activity log** (`pages/activity-log.js`), done: the base's audit log in the prototype's layout: who did what
    (a phrase per action, its summary under it), when, and its area. Search, area and person filters (dates and the
    exact action under Filters); a row opens its before / after. The area comes from the action
    (`dashboard-api/src/modules/audit/audit-log.ts`); an admin's change to their own account is "Sign-in & account".
13. **My account** (`pages/my-account.js`), done: your name, Arabic name, job title and phone (`PATCH /api/v1/auth/me`),
    password, theme and language. Two-step verification is off for this dashboard (`FEATURES.adminTwoFactor`):
    admins sign in with their password; /account/security goes to My account.

## Phase 4: the website shows what the dashboard edits
Listings, blog, website sections, gallery, contact details, links and documents come from the API, not from the
website's own files. Pages refresh when something is published.

## Phase 5: go live
Follow `deploy/hostinger/README.md`:
1. A Hostinger VPS: KVM 2, Ubuntu 24.04, with weekly backups on.
2. Run `setup-server.sh`.
3. Point the domains, turn on HTTPS, and run `deploy.sh`.
4. Fill in the SMTP email settings.
5. Copy the database backups off the server regularly.
