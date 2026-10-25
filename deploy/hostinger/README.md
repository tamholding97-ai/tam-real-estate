# Deploying TAM Real Estate on a Hostinger VPS

> **TAM:** there is no `mobile-api.` address. The mobile API serves the website accounts at
> `https://tam.com.qa/api/v1/` (nginx sends that path to port 4100), so skip the `mobile-api` DNS record
> and certificate below. In `mobile-api/.env.production` set `WEBSITE_ORIGINS=https://tam.com.qa,https://www.tam.com.qa`,
> `LEADS_EMAIL_TO=info@tam.com.qa` and `DOCUMENTS_DIR=/var/www/tam_real_estate-documents` (put the Company
> Profile files there; never inside a served folder). Leave `WEBSITE_API_URL` empty in `website/.env.production`.

Everything (dashboard, Dashboard API, Mobile API, PostgreSQL) runs on one Hostinger **VPS**. nginx sits in front with free HTTPS certificates from Let's Encrypt. A project without one of the apps skips its address, its `.env.production` and its nginx block (`deploy.sh` and PM2 only run the apps the project has).

```
admin.tam.com.qa       ─┐                 ┌─ dashboard      127.0.0.1:3000
api.tam.com.qa         ─┼─ nginx (HTTPS) ─┼─ dashboard API  127.0.0.1:4000 ─┐
mobile-api.example.com  ─┘                 └─ mobile API     127.0.0.1:4100 ─┴─ PostgreSQL 127.0.0.1:5432
```

## Which Hostinger plan

- **Use a VPS, not shared "Web hosting".** The Business and Cloud web-hosting plans can run a Node.js app, but not this one: it needs several Node.js apps, PostgreSQL (those plans only connect to external databases), background jobs inside the Dashboard API, and root access.
- **KVM 2** (2 vCPU, 8 GB RAM, 100 GB NVMe) is the right start: it builds and runs all three apps and PostgreSQL comfortably. KVM 1 (4 GB) works for testing but is tight while building. Move to KVM 4 later if needed; Hostinger upgrades in place.
- Pick the data-centre closest to your members, choose the **Ubuntu 24.04** template, and turn on Hostinger's **weekly backups** (the deploy script also takes a database backup before every migration).
- Promotional prices are for the first term; renewals cost more.

## 1. DNS

In your domain's DNS (Hostinger hPanel → Domains → DNS, or wherever the domain is), add **A records** pointing at the VPS IP for each app the project has: `@` and `www` (the website), `admin`, `api`, `mobile-api`.

## 2. Server setup (once, as root)

```bash
ssh root@<vps-ip>
git clone https://github.com/your-account/tam_real_estate.git /tmp/tam_real_estate   # or scp setup-server.sh and tune-postgres.sh into one folder
bash /tmp/tam_real_estate/deploy/hostinger/setup-server.sh
```

It installs Node.js 22, PostgreSQL, nginx, certbot and PM2, turns on the firewall (SSH + web only), sizes PostgreSQL for the server (`tune-postgres.sh`, see **Database load**), creates the `tam_real_estate` user and database, and **prints `DATABASE_URL` once**: save it.

The repository is private: give the server read access with a **deploy key** (`ssh-keygen` as the `tam_real_estate` user, add the public key in GitHub → repo → Settings → Deploy keys, read-only), then clone with the `git@github.com:` address.

## 3. Code and settings (as the `tam_real_estate` user)

```bash
su - tam_real_estate
git clone git@github.com:your-account/tam_real_estate.git ~/tam_real_estate
cd ~/tam_real_estate
cp website/.env.example website/.env.production
cp dashboard/.env.example dashboard/.env.production
cp dashboard-api/.env.example dashboard-api/.env.production
cp mobile-api/.env.example mobile-api/.env.production
chmod 600 */.env.production
```

The server uses `.env.production` only (`.env.local` stays for development). Next.js lets `.env.local` override `.env.production`, so `deploy.sh` refuses to run while a `.env.local` exists on the server.

Fill them in (`nano dashboard-api/.env.production`, etc.):

| File | Setting | Value |
| --- | --- | --- |
| `dashboard-api` and `mobile-api` | `DATABASE_URL` | from step 2 (the same database) |
| `website/.env.production` | `SITE_URL` | `https://tam.com.qa` (the sitemap and sharing previews use it) |
| | `CONTACT_TO`, `SMTP_*`, `MAIL_FROM` | where the contact form's messages go, and your mail server |
| | `NEXT_PUBLIC_GA_ID` | optional: Google Analytics (baked in at build time) |
| `dashboard/.env.production` | `NEXT_PUBLIC_API_URL` | `https://api.tam.com.qa` (baked in at build time) |
| `dashboard-api/.env.production` | `JWT_SECRET` | `openssl rand -base64 48` |
| | `CORS_ORIGINS` | `https://admin.tam.com.qa` |
| | `DASHBOARD_URL` | `https://admin.tam.com.qa` (links in "forgot password" emails) |
| | `SMTP_*`, `MAIL_FROM` | your mail provider (Hostinger email works: `smtp.hostinger.com`, port 465, `SMTP_SECURE=true`) |
| | `FIREBASE_SERVICE_ACCOUNT_FILE` | `/home/tam_real_estate/secrets/firebase-service-account.json` (upload with `scp`, then `chmod 600`) |
| | `FCM_ANDROID_CHANNEL_ID` | Optional: the Android notification channel id the app creates (e.g. `tam_real_estate_notifications`) |
| | `TWO_FACTOR_ENCRYPTION_KEY` | `openssl rand -hex 32`: encrypts admins' two-step verification secrets (keep it: changing it turns off everyone's two-step verification) |
| | `SEED_*` | first admin accounts (a strong `SEED_ADMIN_PASSWORD`, changed after first sign-in) |
| | `STORAGE_DRIVER`, `UPLOADS_DIR`, `MEDIA_BASE_URL` | `local`, `/var/www/tam_real_estate-media`, `https://api.tam.com.qa/media` (see **Images** below) |
| `mobile-api/.env.production` | `JWT_SECRET` | a **different** `openssl rand -base64 48` |
| | `GOOGLE_CLIENT_IDS`, `APPLE_CLIENT_IDS` | the app's Google / Apple sign-in client ids (empty: that sign-in is off) |
| | `SMTP_*`, `MAIL_FROM` | as in development. **Required for email sign-up**: the codes are emailed |
| | `TWO_FACTOR_ENCRYPTION_KEY` | a **different** `openssl rand -hex 32` (members' two-step verification) |
| | `CORS_ORIGINS` | only when the app has a web version: `https://app.tam.com.qa` |
| | `SMS_PROVIDER=twilio`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_MESSAGING_SERVICE_SID` (or `TWILIO_FROM`) | SMS codes through Twilio; until set, SMS codes aren't sent: the app gets "code sent" and the code is in `pm2 logs tam_real_estate-mobile-api` (temporary) |
| | `MIN_APP_VERSION_*`, `LATEST_APP_VERSION_*`, `STORE_URL_*` | optional: the dashboard's Super Admin → App versions replaces them once saved |
| | `API_DOCS` | `off` unless you want Swagger public |
| | `MEDIA_BASE_URL` | the same `https://api.tam.com.qa/media` |

Never commit these files or the Firebase key.

## 4. First deploy

```bash
cd ~/tam_real_estate
bash deploy/hostinger/deploy.sh main     # install, back up + migrate the DB, build, start
NODE_ENV=production npm run db:seed      # first time only: creates the SEED_* admin accounts
pm2 startup systemd -u tam_real_estate --hp /home/tam_real_estate   # prints one command: run it as root
pm2 save
```

## 5. nginx and HTTPS (as root)

```bash
cp /home/tam_real_estate/tam_real_estate/deploy/hostinger/nginx.conf /etc/nginx/sites-available/tam_real_estate
sed -i 's/example\.com/yourdomain.com/g' /etc/nginx/sites-available/tam_real_estate
ln -s /etc/nginx/sites-available/tam_real_estate /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx
# one -d per address the project has, e.g.:
certbot --nginx -d yourdomain.com -d www.yourdomain.com -d admin.yourdomain.com -d api.yourdomain.com -d mobile-api.yourdomain.com
```

Certbot adds HTTPS and renews the certificates automatically.

The config also limits requests per client address before they reach the apps: 20 a second (bursts of 60) in general and 2 a second (bursts of 10) on `/api/v1/auth/`. A flooding address gets HTTP 429 with `{ "success": false, "code": "TOO_MANY_REQUESTS" }`. The apps add their own limits per account, email and number. If real users ever hit 429 (many phones share one mobile-network address), raise `rate` / `burst` in the file and run `nginx -t && systemctl reload nginx`.

## 6. Check

- `https://yourdomain.com` → the website; send the contact form once to check the email arrives.
- `https://admin.yourdomain.com` → sign in with the seeded super admin.
- `https://api.yourdomain.com/api/v1/health` and `https://mobile-api.yourdomain.com/api/v1/app/version` answer JSON.
- `pm2 status` shows every app `online`; `pm2 logs` shows errors; `api_error_logs` in the database has the details.
- `https://api.yourdomain.com/api/docs` / `https://mobile-api.yourdomain.com/api/docs` only answer with `API_DOCS=on`.
- Give the Flutter app `https://mobile-api.yourdomain.com` as its base URL.

## Updating

```bash
su - tam_real_estate && cd ~/tam_real_estate && bash deploy/hostinger/deploy.sh main
```

Each deploy backs up the database to `~/backups` (kept 14 days) before migrating. To restore one: `pg_restore --clean -d "$DATABASE_URL" ~/backups/<file>.dump`. Copy backups off the server now and then (Hostinger's VPS backups cover the whole disk weekly).

## Database load

`tune-postgres.sh` sizes PostgreSQL from the server's memory (out of the box it uses 128 MB whatever the
server has), turns on `pg_stat_statements` and logs queries slower than half a second. `setup-server.sh`
runs it; on a server set up before it existed, and after moving to a bigger plan, run it once as root:

```bash
bash /home/tam_real_estate/tam_real_estate/deploy/hostinger/tune-postgres.sh
```

It restarts PostgreSQL (a few seconds in which requests fail), so pick a quiet time.

**Which queries cost the most**, in total time since the last reset (as root):

```bash
sudo -u postgres psql -d postgres -c "
  SELECT round(total_exec_time) AS total_ms, calls, round(mean_exec_time::numeric, 1) AS mean_ms, rows,
         left(regexp_replace(query, '\s+', ' ', 'g'), 120) AS query
  FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 15"
```

Start a fresh measurement (e.g. after a deploy) with `sudo -u postgres psql -d postgres -c "SELECT pg_stat_statements_reset()"`.
Slow queries are in `/var/log/postgresql/` (without their values, which can hold members' details).

The Mobile API keeps what is the same for every member (legal pages, help, settings) in memory for
`CACHE_SECONDS` (default 30): a change in the dashboard shows in the app within that time.

## Images (pictures uploaded in the dashboard)

Pictures uploaded in the dashboard are checked, resized to WebP (400 / 900 / 1600 px wide) and saved
on this server's disk, one row per file in the `attachments` table. nginx serves them at
`https://api.tam.com.qa/media/...` (the `location /media/` block). One-time setup, as root:

```bash
mkdir -p /var/www/tam_real_estate-media
chown tam_real_estate:tam_real_estate /var/www/tam_real_estate-media
chmod 755 /var/www/tam_real_estate-media
```

Then in **both** `dashboard-api/.env.production` and `mobile-api/.env.production`:
`MEDIA_BASE_URL=https://api.tam.com.qa/media`, and in `dashboard-api/.env.production` also
`STORAGE_DRIVER=local` and `UPLOADS_DIR=/var/www/tam_real_estate-media`. The folder is outside the code, so
deploys never touch it.

**Backups:** the database backups don't include the pictures. Hostinger's weekly VPS backup covers the
disk; also copy the folder off the server now and then, e.g. from your computer:
`rsync -az tam_real_estate@<server>:/var/www/tam_real_estate-media/ ./tam_real_estate-media-backup/`.

**Moving to cloud storage later** (Cloudflare R2 / AWS S3, when there are many pictures or the app has
many users): all file access goes through `dashboard-api/src/lib/storage.ts` and every row records
its `storage`, so it's a new driver plus copying the folder to the bucket and pointing
`MEDIA_BASE_URL` at the bucket's address.
