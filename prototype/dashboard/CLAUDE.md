# Dashboard prototype: the spec (reference only)

This is the updated TAM Real Estate dashboard prototype. It is the spec for every dashboard screen: pages, fields,
statuses, wording in English and Arabic, and the look. It is a plain HTML/CSS/JS mock that keeps sample data in
the browser, and it is not part of the app.
- Don't edit it.
- Don't copy its code into the app as-is. Build each screen in `dashboard/` with the base's components, backed by the
  API and PostgreSQL (see BUILD-PLAN.md at the project root).
- Don't carry over its demo accounts, demo password or browser storage.

To see it, open `index.html` (English) or `ar.html` (Arabic) in a browser and sign in with a demo card. Read only
the file you need. The photos are in `images/`.

## Where to look
| To find | Open |
|---|---|
| A page's layout and behaviour | `js/pages/<page>.js`: `VIEWS[...]` draws the page; `ACT[...]`, `FORM[...]`, `DRAWERS[...]` handle actions |
| The data each page needs | `js/sample-data.js` (`seedDB()`: every record's fields) and `js/site-data.js` (listings, articles, texts) |
| Every label in English and Arabic | `js/words-dashboard.js`, `js/words-website.js`: `'key': ['English', 'Arabic']`. Reuse the wording in `messages/en.json` and `ar.json` |
| Menu order and groups | `js/shell.js` (`railNavHTML`), `js/core.js` (`ROUTES`, `NAVKEY`) |
| Permission areas and what Admin gets | `js/core.js` (`PERMS`) |
| Colours (light and dark) | `css/theme.css` |
| Side menu, top bar, buttons, fields, cards, KPI tiles, charts, tables | `css/base.css` |
| Drawer, dialogs, toasts, and page-specific styles | `css/components.css` |
| Phone and tablet layouts | `css/responsive.css` |
| Icons | `js/icons.js` (SVG symbols) |

| Page | File |
|---|---|
| Overview | js/pages/overview.js |
| Inquiries and the inquiry drawer | js/pages/inquiries.js |
| Live Chat | js/pages/chat.js |
| Clients (website accounts) and the client drawer | js/pages/clients.js |
| Properties and the listing editor | js/pages/properties.js |
| Saved Gallery (media library) | js/pages/saved-gallery.js |
| Shared engine for the website-section pages | js/website-forms.js |
| General Settings, About the Group, Contact & Working Hours, Link Control, Group Companies, Fields of Work, Partners, Photos & Videos | js/pages/website-sections.js |
| Company Profiles (documents and downloads) | js/pages/company-profiles.js |
| Blog (articles) | js/pages/blog.js |
| Admin Team | js/pages/admin-team.js |
| Activity Log | js/pages/activity-log.js |
| My Account | js/pages/my-account.js |
| Drop-down Lists | js/lists.js |
| Sign-in | js/sign-in.js |
