# documents/ (private)

The files on the website's Company Profile page. They are never served directly: the only way to them
is the download form (`POST /api/v1/website/documents/{key}/download`), which records who downloaded
them and emails the team. Which files exist is the `website_documents` table (seeded in
`database/seeds/004_website_accounts.sql`; later edited in the dashboard).

- Development: put the files here (they're git-ignored, except this README).
- Server: a folder outside the code, set as `DOCUMENTS_DIR` in `mobile-api/.env.production`.
