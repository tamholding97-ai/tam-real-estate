import { queryOne, queryRows } from "@/lib/db";
import type { Locale } from "@/config/constants";
import { ok } from "@/lib/response";
import { websiteAsset } from "@/lib/website";
import { hasPermission } from "@/middleware/auth.middleware";
import { route } from "@/middleware/route";

// Overview (the dashboard's first page), as in the prototype: what came in from tam.com.qa. Requests
// waiting for a first reply, booked viewings, website accounts and downloads; requests per day for the
// last 30 days, where every request stands, the viewing schedule for the next 14 days, requests per
// property for the last 90 days and the latest sign-ups. All of it needs members.view (website accounts
// and their requests). One round trip, every figure computed in the database (server time zone).

const refOf = (kind: string, refNo: string | number) => `${kind === "viewing" ? "VR" : "EN"}-${String(refNo).padStart(6, "0")}`;
const pick = (en: string, ar: string, locale: Locale) => (locale === "ar" ? ar || en : en);

interface Counts {
  new: number;
  contacted: number;
  scheduled: number;
  closed: number;
  oldest_new_at: Date | null;
  upcoming: number;
  clients: number;
  clients_month: number;
  downloads_30: number;
  on_site: number;
}

// GET /api/v1/dashboard/overview  (any signed-in admin) -> { requests, clients, downloads } (null: not allowed)
export const overview = route(async ({ user, locale }) => {
  if (!hasPermission(user, "members.view")) return ok({ requests: null, clients: null, downloads: null });

  const [counts, next, perDay, waiting, schedule, byProperty, removed, latest] = await Promise.all([
    queryOne<Counts>(
      `SELECT count(*) FILTER (WHERE stage = 'new')::int AS new, count(*) FILTER (WHERE stage = 'contacted')::int AS contacted,
              count(*) FILTER (WHERE stage = 'scheduled')::int AS scheduled, count(*) FILTER (WHERE stage = 'closed')::int AS closed,
              min(created_at) FILTER (WHERE stage = 'new') AS oldest_new_at,
              count(*) FILTER (WHERE stage = 'scheduled' AND scheduled_date BETWEEN current_date AND current_date + 13)::int AS upcoming,
              (SELECT count(*)::int FROM members WHERE source = 'website' AND status NOT IN ('deactivated', 'deleted')) AS clients,
              (SELECT count(*)::int FROM members WHERE source = 'website' AND status <> 'deleted' AND created_at >= date_trunc('month', now())) AS clients_month,
              (SELECT count(*)::int FROM document_requests WHERE created_at > now() - interval '30 days') AS downloads_30,
              (SELECT count(*)::int FROM listings WHERE is_visible) AS on_site
       FROM property_requests`,
    ),
    queryOne<{ date: string; slot: string; time: string | null }>(
      `SELECT to_char(scheduled_date, 'YYYY-MM-DD') AS date, scheduled_slot AS slot, to_char(scheduled_time, 'HH24:MI') AS time
       FROM property_requests WHERE stage = 'scheduled' AND scheduled_date BETWEEN current_date AND current_date + 13
       ORDER BY scheduled_date, scheduled_time NULLS LAST, scheduled_slot LIMIT 1`,
    ),
    queryRows<{ day: string; viewing: number; enquiry: number }>(
      `SELECT d::date::text AS day,
              count(pr.id) FILTER (WHERE pr.kind = 'viewing')::int AS viewing, count(pr.id) FILTER (WHERE pr.kind = 'enquiry')::int AS enquiry
       FROM generate_series(date_trunc('day', now()) - interval '29 days', date_trunc('day', now()), interval '1 day') d
       LEFT JOIN property_requests pr ON pr.created_at >= d AND pr.created_at < d + interval '1 day'
       GROUP BY d ORDER BY d`,
    ),
    // Waiting for a first reply, oldest first
    queryRows<{ id: string; ref_no: string; kind: string; property_name: string; created_at: Date; member_id: string; member_name: string }>(
      `SELECT pr.id, pr.ref_no, pr.kind, pr.property_name, pr.created_at, m.id AS member_id, m.name AS member_name
       FROM property_requests pr JOIN members m ON m.id = pr.member_id
       WHERE pr.stage = 'new' ORDER BY pr.created_at LIMIT 6`,
    ),
    queryRows<{ id: string; ref_no: string; kind: string; property_name: string; date: string; slot: string; time: string | null; member_id: string; member_name: string; with_id: string | null; with_name: string | null }>(
      `SELECT pr.id, pr.ref_no, pr.kind, pr.property_name, to_char(pr.scheduled_date, 'YYYY-MM-DD') AS date, pr.scheduled_slot AS slot,
              to_char(pr.scheduled_time, 'HH24:MI') AS time, m.id AS member_id, m.name AS member_name, u.id AS with_id, u.name AS with_name
       FROM property_requests pr JOIN members m ON m.id = pr.member_id LEFT JOIN users u ON u.id = pr.scheduled_with
       WHERE pr.stage = 'scheduled' AND pr.scheduled_date BETWEEN current_date AND current_date + 13
       ORDER BY pr.scheduled_date, pr.scheduled_time NULLS LAST, pr.scheduled_slot`,
    ),
    // Every listing, busiest first
    queryRows<{ id: string; name_en: string; name_ar: string; photos: { src: string; thumb?: string }[]; n: number }>(
      `SELECT l.id, l.name_en, l.name_ar, l.photos,
              (SELECT count(*)::int FROM property_requests pr WHERE pr.listing_id = l.id AND pr.created_at > now() - interval '90 days') AS n
       FROM listings l ORDER BY n DESC, l.sort_order, l.name_en`,
    ),
    // Requests for listings that were since removed
    queryOne<{ n: number }>(`SELECT count(*)::int AS n FROM property_requests WHERE listing_id IS NULL AND created_at > now() - interval '90 days'`),
    queryRows<{ id: string; name: string; email: string | null; created_at: Date }>(
      `SELECT id, name, email, created_at FROM members WHERE source = 'website' AND status <> 'deleted' ORDER BY created_at DESC LIMIT 5`,
    ),
  ]);
  const c = counts!;

  return ok({
    requests: {
      /** Waiting for a first reply, and since when */
      new: c.new,
      oldestNewAt: c.oldest_new_at?.toISOString() ?? null,
      /** Booked viewings in the next 14 days (today included), and the first of them */
      upcoming: c.upcoming,
      next,
      byStage: { new: c.new, contacted: c.contacted, scheduled: c.scheduled, closed: c.closed },
      /** The last 30 days, oldest first */
      perDay,
      waiting: waiting.map((r) => ({
        id: r.id,
        ref: refOf(r.kind, r.ref_no),
        kind: r.kind,
        property: r.property_name,
        at: r.created_at.toISOString(),
        client: { id: r.member_id, name: r.member_name },
      })),
      schedule: schedule.map((r) => ({
        id: r.id,
        ref: refOf(r.kind, r.ref_no),
        property: r.property_name,
        date: r.date,
        slot: r.slot,
        time: r.time,
        client: { id: r.member_id, name: r.member_name },
        with: r.with_id ? { id: r.with_id, name: r.with_name } : null,
      })),
      /** The last 90 days */
      byProperty: byProperty.map((r) => ({
        id: r.id,
        name: pick(r.name_en, r.name_ar, locale),
        thumb: r.photos[0] ? websiteAsset(r.photos[0].thumb ?? r.photos[0].src) : null,
        count: r.n,
      })),
      removedListings: removed?.n ?? 0,
      listingsOnSite: c.on_site,
    },
    clients: {
      total: c.clients,
      newThisMonth: c.clients_month,
      latest: latest.map((m) => ({ id: m.id, name: m.name, email: m.email, at: m.created_at.toISOString() })),
    },
    downloads: { last30Days: c.downloads_30 },
  });
});
