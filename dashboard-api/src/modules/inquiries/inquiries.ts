import { z } from "zod";
import { PAGE_SIZE_MAX, type Locale } from "@/config/constants";
import { audit } from "@/lib/audit";
import { CSV_MAX_ROWS, csvResponse } from "@/lib/csv";
import { queryOne, queryRows, withTransaction, type Queryable } from "@/lib/db";
import { AppError, Errors } from "@/lib/errors";
import { ok } from "@/lib/response";
import { websiteAsset } from "@/lib/website";
import { requirePermission } from "@/middleware/auth.middleware";
import { parseBody, parseQuery, route } from "@/middleware/route";
import { assertInList, listCode } from "@/modules/lists/lists";
import { presentStamp, requestStampSql, type StampRow } from "@/lib/stamp";
import { isoDate, isUuid, likePattern, optionalQuery, queryWithDefault } from "@/utils/validation";

// Inquiries (the prototype's Inquiries page and drawer): the viewing requests and enquiries that
// signed-in visitors send from property pages. new → contacted → scheduled (a booked viewing) →
// closed (with an outcome), and reopen. Assign to a team member, team notes, the history of each
// request, CSV of the filtered list, delete. Every change goes in the request's history and the audit log.

export const STAGES = ["new", "contacted", "scheduled", "closed"] as const;
// The viewing times and outcomes are drop-down lists (modules/lists)

// ---------------------------------------------------------------- validation

const listQuery = z.object({
  page: queryWithDefault(z.coerce.number().int().min(1), 1),
  pageSize: queryWithDefault(z.coerce.number().int().min(1).max(PAGE_SIZE_MAX), 20),
  // Name, email, phone, reference (VR-000123), property or message
  search: optionalQuery(z.string().trim().max(100)),
  stage: optionalQuery(z.enum(STAGES)),
  kind: optionalQuery(z.enum(["viewing", "enquiry"])),
  listing: optionalQuery(z.string().uuid()),
  // me · none (unassigned) · an admin's id
  assignee: optionalQuery(z.union([z.enum(["me", "none"]), z.string().uuid()])),
  format: optionalQuery(z.enum(["json", "csv"])),
});

const scheduleBody = z.object({
  date: isoDate,
  slot: listCode,
  // Optional exact time, HH:MM
  time: z.preprocess((v) => (v === "" ? null : v), z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM").nullable().optional()),
  withId: z.string().uuid(),
  note: z.string().trim().max(1000).optional(),
});
const closeBody = z.object({ outcome: listCode, note: z.string().trim().max(1000).optional() });
const assignBody = z.object({ userId: z.string().uuid().nullable() });
const noteBody = z.object({ body: z.string().trim().min(1, "Write a note").max(1000) });

// ---------------------------------------------------------------- reading

const refOf = (kind: string, refNo: string | number) => `${kind === "viewing" ? "VR" : "EN"}-${String(refNo).padStart(6, "0")}`;
const pick = (en: string, ar: string, locale: Locale) => (locale === "ar" ? ar || en : en);
const day = (column: string) => `to_char(${column}, 'YYYY-MM-DD')`;

interface InquiryRow extends StampRow {
  id: string;
  ref_no: string;
  kind: "viewing" | "enquiry";
  stage: (typeof STAGES)[number];
  outcome: string | null;
  property_name: string;
  listing_id: string | null;
  listing_name_en: string | null;
  listing_name_ar: string | null;
  listing_photos: { src: string; thumb?: string }[] | null;
  preferred_date: string | null;
  time_slot: string | null;
  message: string | null;
  locale: "en" | "ar";
  scheduled_date: string | null;
  scheduled_slot: string | null;
  scheduled_time: string | null;
  scheduled_with: string | null;
  scheduled_with_name: string | null;
  schedule_note: string;
  assigned_to: string | null;
  assigned_to_name: string | null;
  first_reply_at: Date | null;
  closed_at: Date | null;
  created_at: Date;
  member_id: string;
  member_name: string;
  member_email: string | null;
  member_phone: string | null;
  member_status: string;
}

const SELECT = `
  SELECT pr.id, pr.ref_no::text, pr.kind, pr.stage, pr.outcome, pr.property_name, pr.listing_id,
         l.name_en AS listing_name_en, l.name_ar AS listing_name_ar, l.photos AS listing_photos,
         ${day("pr.preferred_date")} AS preferred_date, pr.time_slot, pr.message, pr.locale,
         ${day("pr.scheduled_date")} AS scheduled_date, pr.scheduled_slot, to_char(pr.scheduled_time, 'HH24:MI') AS scheduled_time,
         pr.scheduled_with, sw.name AS scheduled_with_name, pr.schedule_note,
         pr.assigned_to, asg.name AS assigned_to_name, pr.first_reply_at, pr.closed_at, pr.created_at,
         m.id AS member_id, m.name AS member_name, m.email AS member_email, m.phone AS member_phone, m.status AS member_status,
         ${requestStampSql("pr")}
  FROM property_requests pr
  JOIN members m ON m.id = pr.member_id
  LEFT JOIN listings l ON l.id = pr.listing_id
  LEFT JOIN users sw ON sw.id = pr.scheduled_with
  LEFT JOIN users asg ON asg.id = pr.assigned_to`;

const person = (id: string | null, name: string | null) => (id ? { id, name: name ?? "" } : null);

const present = (r: InquiryRow, locale: Locale) => ({
  id: r.id,
  ref: refOf(r.kind, r.ref_no),
  kind: r.kind,
  stage: r.stage,
  /** Closed only */
  outcome: r.outcome,
  /** As the website named it when sent; the listing's current name when it still exists */
  property: r.listing_name_en ? pick(r.listing_name_en, r.listing_name_ar ?? "", locale) : r.property_name,
  listingId: r.listing_id,
  thumb: r.listing_photos?.[0] ? websiteAsset(r.listing_photos[0].thumb ?? r.listing_photos[0].src) : null,
  /** Viewing requests: the visitor's preferred day and part of the day */
  preferredDate: r.preferred_date,
  timeSlot: r.time_slot,
  message: r.message,
  /** The website's language they used (en / ar): replies are written in it */
  locale: r.locale,
  /** The booked viewing, when there is one (kept after closing) */
  schedule: r.scheduled_date
    ? { date: r.scheduled_date, slot: r.scheduled_slot, time: r.scheduled_time, with: person(r.scheduled_with, r.scheduled_with_name), note: r.schedule_note }
    : null,
  assignee: person(r.assigned_to, r.assigned_to_name),
  firstReplyAt: r.first_reply_at?.toISOString() ?? null,
  closedAt: r.closed_at?.toISOString() ?? null,
  createdAt: r.created_at.toISOString(),
  ...presentStamp(r),
  client: { id: r.member_id, name: r.member_name, email: r.member_email, phone: r.member_phone, deleted: r.member_status === "deleted" },
});

function listWhere(q: z.infer<typeof listQuery>, userId: string, withStage: boolean) {
  const values: unknown[] = [];
  const where: string[] = [];
  const add = (sql: (i: number) => string, value: unknown) => {
    values.push(value);
    where.push(sql(values.length));
  };
  if (q.search) {
    const ref = q.search.match(/^(?:vr|en)?-?0*(\d{1,12})$/i);
    values.push(likePattern(q.search));
    const i = values.length;
    const text = ["m.name", "m.email", "m.phone", "pr.property_name", "pr.message"].map((c) => `${c} ILIKE $${i}`).join(" OR ");
    if (ref) {
      values.push(ref[1]);
      where.push(`(${text} OR pr.ref_no::text = $${values.length})`);
    } else where.push(`(${text})`);
  }
  if (withStage && q.stage) add((i) => `pr.stage = $${i}`, q.stage);
  if (q.kind) add((i) => `pr.kind = $${i}`, q.kind);
  if (q.listing) add((i) => `pr.listing_id = $${i}`, q.listing);
  if (q.assignee === "none") where.push("pr.assigned_to IS NULL");
  else if (q.assignee) add((i) => `pr.assigned_to = $${i}`, q.assignee === "me" ? userId : q.assignee);
  return { sql: where.length ? `WHERE ${where.join(" AND ")}` : "", values };
}

// New: oldest first (who waited longest); booked: soonest viewing first; otherwise newest first
const ORDER: Record<string, string> = {
  new: "pr.created_at ASC",
  scheduled: "pr.scheduled_date ASC, pr.scheduled_time ASC NULLS LAST, pr.created_at DESC",
};

const notFound = () => new AppError("INQUIRY_NOT_FOUND", "Inquiry not found");

async function findInquiry(id: string, q?: Queryable) {
  return isUuid(id) ? queryOne<InquiryRow>(`${SELECT} WHERE pr.id = $1`, [id], q) : null;
}

/** One request with its listing, notes and history (newest first) */
async function detail(id: string, locale: Locale) {
  const row = await findInquiry(id);
  if (!row) throw notFound();
  const [listing, notes, history] = await Promise.all([
    row.listing_id
      ? queryOne<{ area_en: string; area_ar: string; purposes: string[]; rent_from: number | null; buy_from: string | null; is_visible: boolean }>(
          `SELECT area_en, area_ar, purposes, rent_from, buy_from::text, is_visible FROM listings WHERE id = $1`,
          [row.listing_id],
        )
      : null,
    queryRows<{ id: string; body: string; created_at: Date; user_id: string | null; user_name: string | null }>(
      `SELECT n.id, n.body, n.created_at, n.user_id, u.name AS user_name FROM inquiry_notes n LEFT JOIN users u ON u.id = n.user_id
       WHERE n.request_id = $1 ORDER BY n.created_at`,
      [id],
    ),
    queryRows<{ id: string; type: string; data: Record<string, unknown>; at: Date; user_id: string | null; user_name: string | null }>(
      `SELECT h.id::text, h.type, h.data, h.at, h.user_id, u.name AS user_name FROM inquiry_history h LEFT JOIN users u ON u.id = h.user_id
       WHERE h.request_id = $1 ORDER BY h.at DESC, h.id DESC`,
      [id],
    ),
  ]);
  return {
    ...present(row, locale),
    /** Both languages, for replies written in the client's */
    propertyNames: { en: row.listing_name_en ?? row.property_name, ar: row.listing_name_ar || row.listing_name_en || row.property_name },
    listing: listing && {
      area: pick(listing.area_en, listing.area_ar, locale),
      purposes: listing.purposes,
      rentFrom: listing.rent_from,
      buyFrom: listing.buy_from === null ? null : Number(listing.buy_from),
      visible: listing.is_visible,
    },
    notes: notes.map((n) => ({ id: n.id, body: n.body, at: n.created_at.toISOString(), by: person(n.user_id, n.user_name) })),
    history: history.map((h) => ({ id: h.id, type: h.type, data: h.data, at: h.at.toISOString(), by: person(h.user_id, h.user_name) })),
  };
}

// ---------------------------------------------------------------- routes: reading

// GET /api/v1/inquiries?page&pageSize&search&stage&kind&listing&assignee&format=csv
//   -> { items, total, page, pageSize, counts: { all, new, contacted, scheduled, closed } } (counts ignore the stage)
export const list = route(
  async ({ req, user, locale }) => {
    const q = parseQuery(req, listQuery);
    const { sql, values } = listWhere(q, user.id, true);
    const order = `${ORDER[q.stage ?? ""] ?? "pr.created_at DESC"}, pr.id`;
    if (q.format === "csv") {
      // Every CSV download needs the Export permission
      requirePermission(user, "data.export");
      const rows = await queryRows<InquiryRow>(`${SELECT} ${sql} ORDER BY ${order} LIMIT ${CSV_MAX_ROWS}`, values);
      await audit(req, user.id, { action: "inquiry.export", entityType: "inquiry", summary: `${rows.length} rows` });
      return csvResponse(
        `inquiries-${new Date().toISOString().slice(0, 10)}`,
        ["Ref", "Received", "Type", "Status", "Outcome", "Client", "Email", "Phone", "Property", "Preferred date", "Preferred time", "Booked viewing", "Shown by", "Assigned to", "Message", "Website"],
        rows.map((r) => [
          refOf(r.kind, r.ref_no),
          r.created_at,
          r.kind,
          r.stage,
          r.outcome,
          r.member_name,
          r.member_email,
          r.member_phone,
          present(r, locale).property,
          r.preferred_date,
          r.time_slot,
          r.scheduled_date ? `${r.scheduled_date} ${r.scheduled_time ?? r.scheduled_slot}` : null,
          r.scheduled_with_name,
          r.assigned_to_name,
          r.message,
          r.locale,
        ]),
      );
    }
    const counted = listWhere(q, user.id, false);
    const [rows, counts] = await Promise.all([
      queryRows<InquiryRow>(`${SELECT} ${sql} ORDER BY ${order} LIMIT ${q.pageSize} OFFSET ${(q.page - 1) * q.pageSize}`, values),
      queryOne<Record<"all" | (typeof STAGES)[number], number>>(
        `SELECT count(*)::int AS all, ${STAGES.map((s) => `count(*) FILTER (WHERE pr.stage = '${s}')::int AS ${s}`).join(", ")}
         FROM property_requests pr JOIN members m ON m.id = pr.member_id ${counted.sql}`,
        counted.values,
      ),
    ]);
    return ok({ items: rows.map((r) => present(r, locale)), total: q.stage ? counts![q.stage] : counts!.all, page: q.page, pageSize: q.pageSize, counts });
  },
  { permission: "inquiries.view" },
);

// GET /api/v1/inquiries/summary -> { new } (the menu's badge)
export const summary = route(
  async () => {
    const row = await queryOne<{ n: number }>(`SELECT count(*)::int AS n FROM property_requests WHERE stage = 'new'`);
    return ok({ new: row?.n ?? 0 });
  },
  { permission: "inquiries.view" },
);

// GET /api/v1/inquiries/options -> { team: [{ id, name }], listings: [{ id, name }] }: active admins a request can be
// assigned to (or a viewing shown by), and the website's listings for the property filter
export const options = route(
  async ({ locale }) => {
    const [team, listings] = await Promise.all([
      queryRows<{ id: string; name: string }>(`SELECT id, name FROM users WHERE status = 'active' ORDER BY lower(name)`),
      queryRows<{ id: string; name_en: string; name_ar: string }>(`SELECT id, name_en, name_ar FROM listings ORDER BY sort_order, name_en`),
    ]);
    return ok({ team, listings: listings.map((l) => ({ id: l.id, name: pick(l.name_en, l.name_ar, locale) })) });
  },
  { permission: "inquiries.view" },
);

// GET /api/v1/inquiries/:id -> the request, its client, listing, notes and history
export const get = route<{ id: string }>(async ({ params, locale }) => ok(await detail(params.id, locale)), { permission: "inquiries.view" });

// ---------------------------------------------------------------- routes: changes

type Tx = Parameters<Parameters<typeof withTransaction>[0]>[0];

/** Locks the request, runs the change, then answers with the request as it is now. */
async function change(id: string, locale: Locale, fn: (row: InquiryRow, tx: Tx) => Promise<void>) {
  if (!isUuid(id)) throw notFound();
  await withTransaction(async (tx) => {
    await tx.query(`SELECT 1 FROM property_requests WHERE id = $1 FOR UPDATE`, [id]);
    const row = await findInquiry(id, tx);
    if (!row) throw notFound();
    await fn(row, tx);
  });
  return ok(await detail(id, locale));
}

const history = (tx: Tx, requestId: string, userId: string, type: string, data: Record<string, unknown> = {}) =>
  tx.query(`INSERT INTO inquiry_history (request_id, user_id, type, data) VALUES ($1, $2, $3, $4)`, [requestId, userId, type, JSON.stringify(data)]);

async function addNote(tx: Tx, requestId: string, userId: string, body: string | undefined) {
  if (!body) return;
  await tx.query(`INSERT INTO inquiry_notes (request_id, user_id, body) VALUES ($1, $2, $3)`, [requestId, userId, body]);
}

/** Assigns to `who` when nobody is assigned yet (the first person to act on it) */
async function claim(tx: Tx, row: InquiryRow, userId: string, who: string) {
  if (row.assigned_to) return;
  const target = await queryOne<{ name: string }>(`SELECT name FROM users WHERE id = $1`, [who], tx);
  await tx.query(`UPDATE property_requests SET assigned_to = $2 WHERE id = $1`, [row.id, who]);
  await history(tx, row.id, userId, "assigned", { who, whoName: target?.name ?? "" });
}

const notClosed = (row: InquiryRow) => {
  if (row.stage === "closed") throw Errors.notAllowed("This request is closed. Reopen it first.");
};

// POST /api/v1/inquiries/:id/contacted -> the request (from new; assigns it to you when nobody has it)
export const markContacted = route<{ id: string }>(
  async ({ req, params, user, locale }) =>
    change(params.id, locale, async (row, tx) => {
      if (row.stage !== "new") throw Errors.notAllowed("Only a new request can be marked as contacted");
      await tx.query(`UPDATE property_requests SET stage = 'contacted', first_reply_at = COALESCE(first_reply_at, now()) WHERE id = $1`, [row.id]);
      await history(tx, row.id, user.id, "contacted");
      await claim(tx, row, user.id, user.id);
      await audit(req, user.id, { action: "inquiry.contacted", entityType: "inquiry", entityId: row.id, summary: refOf(row.kind, row.ref_no) }, tx);
    }),
  { permission: "inquiries.manage" },
);

// POST /api/v1/inquiries/:id/schedule { date, slot, time?, withId, note? } -> the request (books or moves the viewing)
export const schedule = route<{ id: string }>(
  async ({ req, params, user, locale }) => {
    const body = await parseBody(req, scheduleBody);
    return change(params.id, locale, async (row, tx) => {
      notClosed(row);
      await assertInList("slot", [body.slot], "Time of day", [row.scheduled_slot, row.time_slot], tx);
      const valid = await queryOne<{ future: boolean; active: boolean }>(
        `SELECT $1::date >= current_date AS future, EXISTS (SELECT 1 FROM users WHERE id = $2 AND status = 'active') AS active`,
        [body.date, body.withId],
        tx,
      );
      if (!valid?.future) throw new AppError("DATE_IN_PAST", "Choose today or a later date");
      if (!valid.active) throw new AppError("USER_NOT_ACTIVE", "Choose an active team member");
      await tx.query(
        `UPDATE property_requests SET stage = 'scheduled', outcome = NULL, closed_at = NULL, scheduled_date = $2, scheduled_slot = $3,
                scheduled_time = $4, scheduled_with = $5, schedule_note = $6, first_reply_at = COALESCE(first_reply_at, now())
         WHERE id = $1`,
        [row.id, body.date, body.slot, body.time ?? null, body.withId, body.note ?? ""],
      );
      await claim(tx, row, user.id, body.withId);
      await history(tx, row.id, user.id, "scheduled", { date: body.date, slot: body.slot, time: body.time ?? null });
      await addNote(tx, row.id, user.id, body.note);
      await audit(
        req,
        user.id,
        { action: "inquiry.scheduled", entityType: "inquiry", entityId: row.id, summary: `${refOf(row.kind, row.ref_no)} · ${body.date} ${body.time ?? body.slot}` },
        tx,
      );
    });
  },
  { permission: "inquiries.manage" },
);

// POST /api/v1/inquiries/:id/close { outcome, note? } -> the request
export const close = route<{ id: string }>(
  async ({ req, params, user, locale }) => {
    const body = await parseBody(req, closeBody);
    return change(params.id, locale, async (row, tx) => {
      notClosed(row);
      await assertInList("outcome", [body.outcome], "Outcome", [], tx);
      await tx.query(`UPDATE property_requests SET stage = 'closed', outcome = $2, closed_at = now() WHERE id = $1`, [row.id, body.outcome]);
      await history(tx, row.id, user.id, "closed", { outcome: body.outcome });
      await addNote(tx, row.id, user.id, body.note);
      await audit(req, user.id, { action: "inquiry.closed", entityType: "inquiry", entityId: row.id, summary: `${refOf(row.kind, row.ref_no)} · ${body.outcome}` }, tx);
    });
  },
  { permission: "inquiries.manage" },
);

// POST /api/v1/inquiries/:id/reopen -> the request (booked again when its viewing is still ahead, otherwise contacted)
export const reopen = route<{ id: string }>(
  async ({ req, params, user, locale }) =>
    change(params.id, locale, async (row, tx) => {
      if (row.stage !== "closed") throw Errors.notAllowed("Only a closed request can be reopened");
      await tx.query(
        `UPDATE property_requests
         SET stage = CASE WHEN scheduled_date >= current_date THEN 'scheduled' ELSE 'contacted' END, outcome = NULL, closed_at = NULL
         WHERE id = $1`,
        [row.id],
      );
      await history(tx, row.id, user.id, "reopened");
      await audit(req, user.id, { action: "inquiry.reopened", entityType: "inquiry", entityId: row.id, summary: refOf(row.kind, row.ref_no) }, tx);
    }),
  { permission: "inquiries.manage" },
);

// PUT /api/v1/inquiries/:id/assignee { userId | null } -> the request
export const assign = route<{ id: string }>(
  async ({ req, params, user, locale }) => {
    const { userId } = await parseBody(req, assignBody);
    return change(params.id, locale, async (row, tx) => {
      if (userId === row.assigned_to) return;
      let name = "";
      if (userId) {
        const target = await queryOne<{ name: string }>(`SELECT name FROM users WHERE id = $1 AND status = 'active'`, [userId], tx);
        if (!target) throw new AppError("USER_NOT_ACTIVE", "Choose an active team member");
        name = target.name;
      }
      await tx.query(`UPDATE property_requests SET assigned_to = $2 WHERE id = $1`, [row.id, userId]);
      await history(tx, row.id, user.id, userId ? "assigned" : "unassigned", userId ? { who: userId, whoName: name } : {});
      await audit(
        req,
        user.id,
        { action: "inquiry.assigned", entityType: "inquiry", entityId: row.id, summary: `${refOf(row.kind, row.ref_no)} · ${name || "nobody"}` },
        tx,
      );
    });
  },
  { permission: "inquiries.manage" },
);

// POST /api/v1/inquiries/:id/notes { body } -> the request
export const note = route<{ id: string }>(
  async ({ req, params, user, locale }) => {
    const { body } = await parseBody(req, noteBody);
    return change(params.id, locale, async (row, tx) => {
      await addNote(tx, row.id, user.id, body);
      await history(tx, row.id, user.id, "note");
      await audit(req, user.id, { action: "inquiry.note", entityType: "inquiry", entityId: row.id, summary: refOf(row.kind, row.ref_no) }, tx);
    });
  },
  { permission: "inquiries.manage" },
);

// DELETE /api/v1/inquiries/:id -> { deleted: true } (also gone from the visitor's "My requests"). The request
// is kept in the database, marked deleted (property_requests_all.deleted_at / deleted_by), and hidden everywhere.
export const remove = route<{ id: string }>(
  async ({ req, params, user }) => {
    if (!isUuid(params.id)) throw notFound();
    const row = await queryOne<{ kind: string; ref_no: string; member_name: string }>(
      `UPDATE property_requests_all pr SET deleted_at = now(), deleted_by = $2
       FROM members m WHERE pr.id = $1 AND pr.deleted_at IS NULL AND m.id = pr.member_id
       RETURNING pr.kind, pr.ref_no::text, m.name AS member_name`,
      [params.id, user.id],
    );
    if (!row) throw notFound();
    await audit(req, user.id, { action: "inquiry.delete", entityType: "inquiry", entityId: params.id, summary: `${refOf(row.kind, row.ref_no)} · ${row.member_name}` });
    return ok({ deleted: true });
  },
  { permission: "inquiries.delete" },
);
