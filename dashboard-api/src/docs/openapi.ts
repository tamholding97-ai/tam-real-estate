// OpenAPI 3 description of the Dashboard API, served at /api/openapi.json and shown by Swagger UI at
// /api/docs. Built from the ROUTES table below: one line per endpoint. Add a line with every new route.

import { APP_NAME } from "@/config/brand";

type Method = "get" | "post" | "put" | "patch" | "delete";
/**
 * Who may call it: "public" (no token), "signedIn" (any admin), "superAdmin", or a permission key
 * (the super admin has every permission).
 */
type Access = "public" | "signedIn" | "superAdmin" | (string & {});
interface RouteDoc {
  method: Method;
  path: string;
  tag: string;
  summary: string;
  access: Access;
  description?: string;
  /** Query parameters (all optional strings unless the description says otherwise) */
  query?: string[];
  /** An example JSON body */
  body?: object;
  /** multipart/form-data fields instead of JSON */
  form?: string[];
  /** ?format=csv answers a CSV file instead of JSON */
  csv?: boolean;
  /** An example of `data` in the answer */
  example?: unknown;
  /** Error codes beyond the usual ones */
  errors?: [string, string][];
}

const PAGE = ["page", "pageSize"];

const ROUTES: RouteDoc[] = [
  // ---------------------------------------------------------------- auth
  {
    method: "post",
    path: "/api/v1/auth/login",
    tag: "Auth",
    access: "public",
    summary: "Sign in",
    body: { email: "owner@example.com", password: "Secret123!" },
    description:
      "Answers `{ accessToken, expiresIn, user }`. With two-step verification on, it answers `{ twoFactorRequired: true, challengeToken }` instead: send the code to /auth/2fa/verify.",
    errors: [
      ["INVALID_CREDENTIALS", "Wrong email or password"],
      ["ACCOUNT_SUSPENDED", "The admin is suspended"],
      ["TOO_MANY_ATTEMPTS", "Wait a few minutes"],
    ],
  },
  {
    method: "post",
    path: "/api/v1/auth/2fa/verify",
    tag: "Auth",
    access: "public",
    summary: "Sign in, step 2: the authenticator code (or a backup code)",
    body: { challengeToken: "eyJ…", code: "123456" },
    errors: [
      ["TWO_FACTOR_CODE_INVALID", "Wrong code"],
      ["TWO_FACTOR_CHALLENGE_EXPIRED", "More than 5 minutes: sign in again"],
      ["TWO_FACTOR_LOCKED", "5 wrong codes: wait 15 minutes"],
    ],
  },
  {
    method: "patch",
    path: "/api/v1/auth/me",
    tag: "Auth",
    access: "signedIn",
    summary: "My account: change your own name, Arabic name, job title and phone",
    body: { titleEn: "Leasing manager", phone: "+974 5555 1234" },
  },
  {
    method: "get",
    path: "/api/v1/auth/me",
    tag: "Auth",
    access: "signedIn",
    summary: "The signed-in admin, their role and permission keys",
    description:
      "`twoFactorSetupRequired: true` (everyone must use two-step verification and this admin hasn't set it up): only /auth/me, /auth/2fa/setup, /auth/2fa/enable and /auth/change-password answer until they do.",
  },
  {
    method: "post",
    path: "/api/v1/auth/change-password",
    tag: "Auth",
    access: "signedIn",
    summary: "Change my password",
    body: { currentPassword: "Old123!x", newPassword: "New456!y" },
  },
  {
    method: "post",
    path: "/api/v1/auth/forgot-password",
    tag: "Auth",
    access: "public",
    summary: "Email a reset link (always answers { sent: true })",
    body: { email: "owner@example.com" },
  },
  {
    method: "post",
    path: "/api/v1/auth/reset-password",
    tag: "Auth",
    access: "public",
    summary: "Set a new password with the link's token",
    body: { token: "…", newPassword: "New456!y" },
  },
  {
    method: "post",
    path: "/api/v1/auth/accept-invite",
    tag: "Auth",
    access: "public",
    summary: "An invited admin sets their password",
    body: { token: "…", newPassword: "New456!y" },
  },
  {
    method: "post",
    path: "/api/v1/auth/2fa/setup",
    tag: "Two-step verification",
    access: "signedIn",
    summary: "A new secret for the authenticator app (not on until /enable)",
    example: { secret: "JBSWY3DP…", otpauthUri: "otpauth://totp/…" },
  },
  {
    method: "post",
    path: "/api/v1/auth/2fa/enable",
    tag: "Two-step verification",
    access: "signedIn",
    summary:
      "Turn it on with the first code; answers 10 backup codes, shown once",
    body: { code: "123456" },
  },
  {
    method: "post",
    path: "/api/v1/auth/2fa/disable",
    tag: "Two-step verification",
    access: "signedIn",
    summary: "Turn it off (password)",
    body: { password: "Secret123!" },
  },
  {
    method: "post",
    path: "/api/v1/auth/2fa/backup-codes",
    tag: "Two-step verification",
    access: "signedIn",
    summary: "New backup codes (the old ones stop working)",
    body: { password: "Secret123!" },
  },

  // ---------------------------------------------------------------- overview
  {
    method: "get",
    path: "/api/v1/dashboard/overview",
    tag: "Overview",
    access: "signedIn",
    summary: "The Overview page: requests waiting and booked, accounts, downloads, requests per day, the viewing schedule",
  },
  {
    method: "get",
    path: "/api/v1/health",
    tag: "Overview",
    access: "public",
    summary: "For uptime checks: the API and its database",
    example: { status: "ok", database: "ok" },
  },

  // ---------------------------------------------------------------- members
  {
    method: "get",
    path: "/api/v1/members",
    tag: "Members",
    access: "members.view",
    summary: "App users, filtered and sorted",
    csv: true,
    query: [
      ...PAGE,
      "search",
      "status",
      "source",
      "segment",
      "dateFrom",
      "dateTo",
      "sortBy",
      "sortDir",
    ],
  },
  {
    method: "get",
    path: "/api/v1/members/segments",
    tag: "Members",
    access: "members.view",
    summary: "How many members are in each group (inactive, new)",
  },
  {
    method: "get",
    path: "/api/v1/members/{id}",
    tag: "Members",
    access: "members.view",
    summary: "One member",
  },
  {
    method: "put",
    path: "/api/v1/members/{id}",
    tag: "Members",
    access: "members.manage",
    summary: "Edit a member's name, email and mobile number",
    body: {
      name: "Mona Saeed",
      email: "mona@example.com",
      phone: "+15551234567",
    },
  },
  {
    method: "patch",
    path: "/api/v1/members/{id}",
    tag: "Members",
    access: "members.manage",
    summary: "Change the status (suspend / deactivate signs them out)",
    body: { status: "suspended" },
  },
  {
    method: "get",
    path: "/api/v1/members/{id}/profile",
    tag: "Members",
    access: "members.view",
    summary: "The member page: details, terms accepted, counts",
  },
  {
    method: "get",
    path: "/api/v1/members/{id}/history/{section}",
    tag: "Members",
    access: "members.view",
    summary:
      "One history list: requests, downloads, signIns, devices, sessions, notifications, activity, legal",
    query: PAGE,
  },
  {
    method: "post",
    path: "/api/v1/members/{id}/two-factor/disable",
    tag: "Members",
    access: "members.manage",
    summary: "Turn off a member's two-step verification (lost phone)",
  },
  {
    method: "post",
    path: "/api/v1/members/{id}/unlock",
    tag: "Members",
    access: "members.manage",
    summary: "Website account: unlock sign-in after 8 wrong passwords",
  },
  {
    method: "post",
    path: "/api/v1/members/{id}/password",
    tag: "Members",
    access: "members.manage",
    summary: "Website account: set a new password (unlocks it and signs it out everywhere)",
    body: { password: "NewPass2026" },
  },

  {
    method: "get",
    path: "/api/v1/members/website-summary",
    tag: "Members",
    access: "members.view",
    summary: "Clients: the stat line and the counts per view (all, active, locked, disabled)",
  },
  { method: "delete", path: "/api/v1/members/{id}", tag: "Members", access: "members.delete", summary: "Delete a website account (its requests stay)" },

  // ---------------------------------------------------------------- inquiries
  {
    method: "get",
    path: "/api/v1/inquiries",
    tag: "Inquiries",
    access: "inquiries.view",
    summary: "Viewing requests and enquiries, filtered, with counts per status",
    csv: true,
    query: [...PAGE, "search", "stage", "kind", "listing", "assignee"],
  },
  { method: "get", path: "/api/v1/inquiries/summary", tag: "Inquiries", access: "inquiries.view", summary: "How many are new (the menu's count)" },
  { method: "get", path: "/api/v1/inquiries/options", tag: "Inquiries", access: "inquiries.view", summary: "Active admins to assign to, and the listings for the filter" },
  { method: "get", path: "/api/v1/inquiries/{id}", tag: "Inquiries", access: "inquiries.view", summary: "A request with its client, property, notes and history" },
  { method: "post", path: "/api/v1/inquiries/{id}/contacted", tag: "Inquiries", access: "inquiries.manage", summary: "Mark a new request as contacted" },
  {
    method: "post",
    path: "/api/v1/inquiries/{id}/schedule",
    tag: "Inquiries",
    access: "inquiries.manage",
    summary: "Book or move the viewing",
    body: { date: "2026-11-05", slot: "evening", time: "17:30", withId: "…", note: "" },
  },
  { method: "post", path: "/api/v1/inquiries/{id}/close", tag: "Inquiries", access: "inquiries.manage", summary: "Close with an outcome", body: { outcome: "done", note: "" } },
  { method: "post", path: "/api/v1/inquiries/{id}/reopen", tag: "Inquiries", access: "inquiries.manage", summary: "Reopen a closed request" },
  { method: "put", path: "/api/v1/inquiries/{id}/assignee", tag: "Inquiries", access: "inquiries.manage", summary: "Assign (null: nobody)", body: { userId: "…" } },
  { method: "post", path: "/api/v1/inquiries/{id}/notes", tag: "Inquiries", access: "inquiries.manage", summary: "Add a team note", body: { body: "Called, no answer" } },
  { method: "delete", path: "/api/v1/inquiries/{id}", tag: "Inquiries", access: "inquiries.delete", summary: "Delete (also gone from the visitor's My requests)" },

  // ---------------------------------------------------------------- feedback
  // ---------------------------------------------------------------- notifications
  {
    method: "get",
    path: "/api/v1/notifications",
    tag: "Notifications",
    access: "notifications.send",
    summary: "Messages sent from the dashboard, newest first",
    query: PAGE,
  },
  {
    method: "post",
    path: "/api/v1/notifications",
    tag: "Notifications",
    access: "notifications.send",
    summary: "Send a message (push, inbox and email copy)",
    body: {
      titleEn: "Hello",
      titleAr: "مرحبًا",
      bodyEn: "News…",
      bodyAr: "أخبار…",
      type: "announcements",
      audience: "all",
    },
    description:
      "`audience`: all | member (with `memberId`) | segment (with `segment`).",
  },
  {
    method: "get",
    path: "/api/v1/notifications/{id}",
    tag: "Notifications",
    access: "notifications.send",
    summary: "One message with its delivery results",
  },
  {
    method: "get",
    path: "/api/v1/notifications/audience",
    tag: "Notifications",
    access: "notifications.send",
    summary: "How many members a message would reach",
    query: ["type", "audience", "memberId", "segment"],
  },
  {
    method: "post",
    path: "/api/v1/notifications/test",
    tag: "Notifications",
    access: "notifications.send",
    summary: "A test push to one member's phones",
    body: { memberId: "…" },
  },
  {
    method: "get",
    path: "/api/v1/notifications/types",
    tag: "Notifications",
    access: "notifications.settings",
    summary: "The notification types (switches in the app)",
  },
  {
    method: "patch",
    path: "/api/v1/notifications/types/{key}",
    tag: "Notifications",
    access: "notifications.settings",
    summary: "Change a type",
    body: { isActive: true, defaultOn: true },
  },

  // ---------------------------------------------------------------- properties
  { method: "get", path: "/api/v1/properties/projects", tag: "Properties", access: "properties.view", summary: "The projects, with occupancy and units per status" },
  {
    method: "patch",
    path: "/api/v1/properties/projects/{id}",
    tag: "Properties",
    access: "properties.manage",
    summary: "Edit a project (names, location, kind, units and occupied per kind)",
    body: { mix: [{ kind: "villas", total: 159, occupied: 71 }] },
  },
  {
    method: "get",
    path: "/api/v1/properties/units",
    tag: "Properties",
    access: "properties.view",
    summary: "Units: projectId, status, type, search (code), sortBy, sortDir, page, pageSize",
  },
  {
    method: "post",
    path: "/api/v1/properties/units",
    tag: "Properties",
    access: "properties.manage",
    summary: "Add a unit",
    body: { projectId: "…", code: "WW-R-11", type: "retail", sizeSqm: 50, rentMonthly: 17000, status: "available" },
  },
  { method: "patch", path: "/api/v1/properties/units/{id}", tag: "Properties", access: "properties.manage", summary: "Edit a unit", body: { status: "reserved" } },
  { method: "delete", path: "/api/v1/properties/units/{id}", tag: "Properties", access: "properties.manage", summary: "Delete a unit (kept)" },
  { method: "get", path: "/api/v1/website/listings", tag: "Website", access: "website.content", summary: "The website's properties in Recommended order, and the projects" },
  {
    method: "post",
    path: "/api/v1/website/listings",
    tag: "Website",
    access: "website.content",
    summary: "Add a property (hidden until shown)",
    body: { slug: "lusail-tower", nameEn: "Lusail Tower", nameAr: "برج لوسيل" },
  },
  { method: "get", path: "/api/v1/website/listings/{id}", tag: "Website", access: "website.content", summary: "A property, with the projects" },
  {
    method: "patch",
    path: "/api/v1/website/listings/{id}",
    tag: "Website",
    access: "website.content",
    summary: "Edit a property's card and page (live on the website when saved; shown ones must be complete: LISTING_INCOMPLETE)",
    body: { rentFrom: 9000, isVisible: true },
  },
  { method: "post", path: "/api/v1/website/listings/{id}/duplicate", tag: "Website", access: "website.content", summary: "A hidden copy to start a similar property from" },
  { method: "delete", path: "/api/v1/website/listings/{id}", tag: "Website", access: "website.content", summary: "Delete a property (its requests stay)" },
  { method: "put", path: "/api/v1/website/listings/order", tag: "Website", access: "website.content", summary: "Recommended order", body: { ids: ["…"] } },

  // ---------------------------------------------------------------- website sections
  {
    method: "get",
    path: "/api/v1/website/sections/{key}",
    tag: "Website",
    access: "website.content",
    summary: "A website section: general (settings.manage), about, contact, links, companies-head, fields-head, partners-head, gallery-head, documents-head",
  },
  { method: "put", path: "/api/v1/website/sections/{key}", tag: "Website", access: "website.content", summary: "Save a section (checked against its schema; kept in the history)", body: { data: {} } },
  { method: "get", path: "/api/v1/website/sections/{key}/history", tag: "Website", access: "website.content", summary: "The section's last 50 saves" },
  { method: "get", path: "/api/v1/website/items/{section}", tag: "Website", access: "website.content", summary: "A list section's items: companies, fields, partners, gallery" },
  { method: "post", path: "/api/v1/website/items/{section}", tag: "Website", access: "website.content", summary: "Add an item", body: { data: {}, isVisible: true } },
  { method: "patch", path: "/api/v1/website/items/{section}/{id}", tag: "Website", access: "website.content", summary: "Edit an item or show / hide it", body: { isVisible: false } },
  { method: "put", path: "/api/v1/website/items/{section}/order", tag: "Website", access: "website.content", summary: "The items' order", body: { ids: ["…"] } },
  { method: "delete", path: "/api/v1/website/items/{section}/{id}", tag: "Website", access: "website.content", summary: "Delete an item" },

  // ---------------------------------------------------------------- saved gallery
  { method: "get", path: "/api/v1/website/media", tag: "Website", access: "website.content", summary: "The Saved Gallery: photos and videos with where each is used, then the documents as files" },
  { method: "post", path: "/api/v1/website/media", tag: "Website", access: "website.content", summary: "Upload a photo (multipart: file)" },
  { method: "post", path: "/api/v1/website/media/video", tag: "Website", access: "website.content", summary: "Add a YouTube or Vimeo link", body: { url: "https://www.youtube.com/watch?v=…", altEn: "…", altAr: "…", poster: "" } },
  { method: "get", path: "/api/v1/website/media/{id}", tag: "Website", access: "website.content", summary: "A photo or video, with where it's used" },
  { method: "patch", path: "/api/v1/website/media/{id}", tag: "Website", access: "website.content", summary: "Edit a photo's description, or a video's title, link and cover", body: { altEn: "…", altAr: "…" } },
  { method: "post", path: "/api/v1/website/media/{id}/file", tag: "Website", access: "website.content", summary: "Replace a photo's picture everywhere it's shown (multipart: file)" },
  { method: "delete", path: "/api/v1/website/media/{id}", tag: "Website", access: "website.content", summary: "Delete an uploaded photo or a video nothing uses" },

  // ---------------------------------------------------------------- drop-down lists
  { method: "get", path: "/api/v1/lists", tag: "Website", access: "signedIn", summary: "The drop-down lists (ptype, loc, amen, slot, interest, cat, sector, partner, album, outcome) with how often each choice is used" },
  { method: "put", path: "/api/v1/lists/{key}", tag: "Website", access: "settings.manage", summary: "Save a list: its choices in order (a new one has no code); a used choice can only be turned off", body: { items: [{ code: "pool", en: "Swimming pool", ar: "مسبح", isActive: true }] } },

  // ---------------------------------------------------------------- blog
  { method: "get", path: "/api/v1/website/articles", tag: "Website", access: "website.content", summary: "Blog articles, the featured one first" },
  {
    method: "post",
    path: "/api/v1/website/articles",
    tag: "Website",
    access: "website.content",
    summary: "Add an article (the address is made from the English title)",
    body: { category: "projects", titleEn: "…", titleAr: "…", excerptEn: "…", excerptAr: "…", bodyEn: "…", bodyAr: "…", readMinutes: 3 },
  },
  { method: "get", path: "/api/v1/website/articles/{id}", tag: "Website", access: "website.content", summary: "An article" },
  { method: "patch", path: "/api/v1/website/articles/{id}", tag: "Website", access: "website.content", summary: "Edit an article (featuring one un-features the other)", body: { isFeatured: true } },
  { method: "delete", path: "/api/v1/website/articles/{id}", tag: "Website", access: "website.content", summary: "Delete an article" },

  // ---------------------------------------------------------------- company profiles
  { method: "get", path: "/api/v1/website/documents", tag: "Website", access: "website.content", summary: "Company Profile documents, in order, with download counts" },
  { method: "post", path: "/api/v1/website/documents", tag: "Website", access: "website.content", summary: "Add a document (multipart: file, and the fields as JSON in data)" },
  { method: "patch", path: "/api/v1/website/documents/{id}", tag: "Website", access: "website.content", summary: "Edit a document's texts, cover or on/off", body: { isActive: false } },
  { method: "post", path: "/api/v1/website/documents/{id}/file", tag: "Website", access: "website.content", summary: "Replace the file (multipart: file; PDF, Word or text)" },
  { method: "put", path: "/api/v1/website/documents/order", tag: "Website", access: "website.content", summary: "The documents' order on the website", body: { ids: ["…"] } },
  { method: "delete", path: "/api/v1/website/documents/{id}", tag: "Website", access: "website.content", summary: "Delete a document (its downloads stay)" },
  {
    method: "get",
    path: "/api/v1/website/documents/downloads",
    tag: "Website",
    access: "members.view",
    summary: "Who downloaded a document, newest first",
    csv: true,
    query: [...PAGE, "search", "document"],
  },

  { method: "get", path: "/api/v1/website/documents/downloads/{id}", tag: "Website", access: "members.view", summary: "A download and the same person's other downloads" },

  // ---------------------------------------------------------------- content
  {
    method: "get",
    path: "/api/v1/support/articles",
    tag: "Help & Support",
    access: "support.manage",
    summary: "The Help & Support questions, in the app's order",
  },
  {
    method: "post",
    path: "/api/v1/support/articles",
    tag: "Help & Support",
    access: "support.manage",
    summary: "Add a question",
    body: {
      questionEn: "…",
      questionAr: "…",
      answerEn: "…",
      answerAr: "…",
      isActive: true,
    },
  },
  {
    method: "patch",
    path: "/api/v1/support/articles/{id}",
    tag: "Help & Support",
    access: "support.manage",
    summary: "Edit a question",
    body: { isActive: false },
  },
  {
    method: "delete",
    path: "/api/v1/support/articles/{id}",
    tag: "Help & Support",
    access: "support.manage",
    summary: "Delete a question (kept in the database)",
  },
  {
    method: "put",
    path: "/api/v1/support/articles/order",
    tag: "Help & Support",
    access: "support.manage",
    summary: "Reorder the questions",
    body: { ids: ["…", "…"] },
  },
  {
    method: "get",
    path: "/api/v1/support/contact",
    tag: "Help & Support",
    access: "support.manage",
    summary: "The Contact Support screen",
  },
  {
    method: "put",
    path: "/api/v1/support/contact",
    tag: "Help & Support",
    access: "support.manage",
    summary: "Edit the Contact Support screen",
    body: {
      email: "support@tam.com.qa",
      titleEn: "…",
      titleAr: "…",
      textEn: "…",
      textAr: "…",
      tipsEn: [],
      tipsAr: [],
    },
  },
  {
    method: "get",
    path: "/api/v1/legal",
    tag: "Legal pages",
    access: "support.manage",
    summary:
      "Terms of use and Privacy policy: the current version and every version",
  },
  {
    method: "post",
    path: "/api/v1/legal/{kind}",
    tag: "Legal pages",
    access: "support.manage",
    summary: "Publish a new version (terms | privacy)",
    body: {
      titleEn: "Terms of use",
      titleAr: "شروط الاستخدام",
      bodyEn: "…",
      bodyAr: "…",
      requiresAcceptance: true,
    },
    description:
      "`requiresAcceptance`: members who accepted an older version are asked to accept this one in the app.",
  },
  {
    method: "get",
    path: "/api/v1/legal/{kind}/{version}",
    tag: "Legal pages",
    access: "support.manage",
    summary: "One version, in full",
  },
  {
    method: "post",
    path: "/api/v1/attachments",
    tag: "Pictures",
    access: "signedIn",
    summary: "Upload a picture (WebP, three sizes)",
    form: ["file", "ownerType", "ownerId", "purpose"],
    description:
      "The owner types and their permissions are in modules/attachments/owners.ts.",
  },
  {
    method: "delete",
    path: "/api/v1/attachments/{id}",
    tag: "Pictures",
    access: "signedIn",
    summary: "Remove a picture (kept on the server)",
  },

  // ---------------------------------------------------------------- admins
  {
    method: "get",
    path: "/api/v1/users",
    tag: "Admins",
    access: "users.view",
    summary: "Admins",
    csv: true,
    query: [...PAGE, "search", "roleId", "status"],
  },
  {
    method: "post",
    path: "/api/v1/users",
    tag: "Admins",
    access: "users.create",
    summary: "Invite an admin (emailed a link)",
    body: { name: "Sara", email: "sara@example.com", roleId: "…" },
  },
  {
    method: "post",
    path: "/api/v1/users/add",
    tag: "Admins",
    access: "users.addDirect",
    summary: "Add an admin with a password (nothing emailed)",
    body: {
      name: "Sara",
      email: "sara@example.com",
      roleId: "…",
      password: "Secret123!",
    },
  },
  {
    method: "patch",
    path: "/api/v1/users/{id}",
    tag: "Admins",
    access: "users.edit",
    summary: "Change an admin: role, name, email, Arabic name, job title, phone (status needs users.suspend)",
    body: { roleId: "…", titleEn: "Leasing manager" },
  },
  {
    method: "delete",
    path: "/api/v1/users/{id}",
    tag: "Admins",
    access: "users.suspend",
    summary: "Remove an admin from the team (kept for the history; their open requests are unassigned)",
  },
  {
    method: "post",
    path: "/api/v1/users/{id}/invite",
    tag: "Admins",
    access: "users.create",
    summary: "A new invite link",
  },
  {
    method: "post",
    path: "/api/v1/users/{id}/password",
    tag: "Admins",
    access: "users.addDirect",
    summary: "Set an admin's password (signs them out everywhere)",
    body: { password: "Secret123!" },
  },
  {
    method: "post",
    path: "/api/v1/users/{id}/two-factor/disable",
    tag: "Admins",
    access: "superAdmin",
    summary: "Turn off an admin's two-step verification (lost phone and codes)",
  },
  {
    method: "get",
    path: "/api/v1/roles",
    tag: "Roles & permissions",
    access: "roles.view",
    summary: "Roles",
    query: ["status"],
  },
  {
    method: "post",
    path: "/api/v1/roles",
    tag: "Roles & permissions",
    access: "roles.manage",
    summary: "Add a role",
    body: { nameEn: "Editor", nameAr: "محرر", copyPermissionsFrom: "…" },
  },
  {
    method: "patch",
    path: "/api/v1/roles/{id}",
    tag: "Roles & permissions",
    access: "roles.manage",
    summary: "Edit a role",
    body: { isActive: false },
  },
  {
    method: "delete",
    path: "/api/v1/roles/{id}",
    tag: "Roles & permissions",
    access: "roles.manage",
    summary: "Delete a role no admin has",
  },
  {
    method: "get",
    path: "/api/v1/permissions",
    tag: "Roles & permissions",
    access: "roles.view",
    summary: "Permissions, roles and who has what",
  },
  {
    method: "put",
    path: "/api/v1/permissions",
    tag: "Roles & permissions",
    access: "roles.manage",
    summary: "Save the permission matrix",
    body: { matrix: { "<roleId>": ["members.view"] } },
  },

  // ---------------------------------------------------------------- super admin
  {
    method: "get",
    path: "/api/v1/maintenance",
    tag: "Super admin",
    access: "superAdmin",
    summary: "Maintenance mode",
  },
  {
    method: "put",
    path: "/api/v1/maintenance",
    tag: "Super admin",
    access: "superAdmin",
    summary: "Turn maintenance mode on or off",
    body: {
      enabled: true,
      messageEn: "Back by 6 pm",
      messageAr: "…",
      until: "2026-10-17T15:00:00.000Z",
    },
  },
  {
    method: "get",
    path: "/api/v1/jobs",
    tag: "Super admin",
    access: "superAdmin",
    summary: "Background jobs and their last runs",
  },
  {
    method: "post",
    path: "/api/v1/jobs/{name}",
    tag: "Super admin",
    access: "superAdmin",
    summary: "Run a job now",
    errors: [
      ["JOB_NOT_FOUND", "No job with this name"],
      ["JOB_RUNNING", "It's running right now"],
    ],
  },

  // ---------------------------------------------------------------- system
  {
    method: "get",
    path: "/api/v1/settings",
    tag: "System",
    access: "settings.view",
    summary: "Settings",
  },
  {
    method: "put",
    path: "/api/v1/settings",
    tag: "System",
    access: "settings.manage",
    summary: "Save settings (requireAdminTwoFactor: super admin only)",
    body: {
      organizationName: "…",
      supportEmail: "support@tam.com.qa",
      defaultLocale: "en",
      sessionTimeoutMinutes: 60,
      requireAdminTwoFactor: false,
    },
  },
  {
    method: "get",
    path: "/api/v1/audit-log",
    tag: "System",
    access: "auditLog.view",
    summary: "The activity log: who changed what, newest first, with each entry's area (inquiries, chat, clients, properties, downloads, content, media, settings, team, account)",
    csv: true,
    query: [
      ...PAGE,
      "search",
      "area",
      "action",
      "userId",
      "entityType",
      "entityId",
      "dateFrom",
      "dateTo",
    ],
  },
  {
    method: "get",
    path: "/api/v1/audit-log/actions",
    tag: "System",
    access: "auditLog.view",
    summary: "The actions recorded so far (for the filter)",
  },
  {
    method: "get",
    path: "/api/v1/audit-log/people",
    tag: "System",
    access: "auditLog.view",
    summary: "Everyone in the log, removed admins too (for the filter)",
  },
  {
    method: "get",
    path: "/api/v1/error-logs",
    tag: "System",
    access: "errorLogs.view",
    summary: "Errors and slow requests from both APIs and the app",
    csv: true,
    query: [
      ...PAGE,
      "source",
      "category",
      "severity",
      "code",
      "search",
      "path",
      "who",
      "platform",
      "appVersion",
      "dateFrom",
      "dateTo",
      "sortBy",
      "sortDir",
    ],
  },
  {
    method: "get",
    path: "/api/v1/error-logs/summary",
    tag: "System",
    access: "errorLogs.view",
    summary: "Counts for the last 24 hours and the most frequent codes",
  },
  {
    method: "get",
    path: "/api/v1/error-logs/{id}",
    tag: "System",
    access: "errorLogs.view",
    summary: "One error in full (stack, context)",
  },
];

const ERROR = { $ref: "#/components/schemas/Error" };
const errorList = (list: [string, string][]) =>
  list.map(([code, why]) => `- \`${code}\` — ${why}`).join("\n");
const ACCESS_TEXT = (a: Access) =>
  a === "public"
    ? "No sign-in."
    : a === "signedIn"
      ? "Any signed-in admin."
      : a === "superAdmin"
        ? "**Super admin only.**"
        : `Permission \`${a}\`.`;

function operation(r: RouteDoc) {
  const pathParams = [...r.path.matchAll(/\{(\w+)\}/g)].map((m) => ({
    name: m[1],
    in: "path",
    required: true,
    schema: { type: "string" },
  }));
  const query = [...(r.query ?? []), ...(r.csv ? ["format"] : [])].map(
    (name) => ({
      name,
      in: "query",
      required: false,
      schema:
        name === "format"
          ? { type: "string", enum: ["csv"] }
          : { type: "string" },
      ...(name === "format"
        ? {
            description:
              "csv: the same list (every page, up to 50,000 rows) as a CSV download",
          }
        : {}),
    }),
  );
  const usual: [string, string][] = [
    ["VALIDATION_ERROR", "A field is missing or invalid; `message` names it"],
    ...(r.access === "public"
      ? []
      : ([["PERMISSION_DENIED", "Not allowed for this admin"]] as [
          string,
          string,
        ][])),
    ...(r.errors ?? []),
  ];
  return {
    tags: [r.tag],
    summary: r.summary,
    description: [ACCESS_TEXT(r.access), r.description]
      .filter(Boolean)
      .join("\n\n"),
    ...(r.access === "public" ? {} : { security: [{ bearerAuth: [] }] }),
    parameters: [
      ...pathParams,
      ...query,
      { $ref: "#/components/parameters/AcceptLanguage" },
    ],
    ...(r.body
      ? {
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { type: "object" },
                example: r.body,
              },
            },
          },
        }
      : {}),
    ...(r.form
      ? {
          requestBody: {
            required: true,
            content: {
              "multipart/form-data": {
                schema: {
                  type: "object",
                  properties: Object.fromEntries(
                    r.form.map((f) => [
                      f,
                      f === "file"
                        ? { type: "string", format: "binary" }
                        : { type: "string" },
                    ]),
                  ),
                },
              },
            },
          },
        }
      : {}),
    responses: {
      [r.method === "post" && /create|Add|Invite|Publish/i.test(r.summary)
        ? 201
        : 200]: {
        description: r.csv
          ? "The page (JSON), or a CSV file with `format=csv`"
          : "OK",
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                success: { type: "boolean", example: true },
                data: {},
              },
            },
            ...(r.example
              ? { example: { success: true, data: r.example } }
              : {}),
          },
          ...(r.csv ? { "text/csv": { schema: { type: "string" } } } : {}),
        },
      },
      400: {
        description: `Failed. Codes:\n\n${errorList(usual)}`,
        content: { "application/json": { schema: ERROR } },
      },
      ...(r.access === "public"
        ? {}
        : {
            401: {
              description: errorList([
                ["AUTH_REQUIRED", "No Bearer token"],
                ["TOKEN_EXPIRED", "Sign in again"],
                ["TOKEN_INVALID", "Sign in again"],
                [
                  "TWO_FACTOR_SETUP_REQUIRED",
                  "Two-step verification is required: set it up first",
                ],
              ]),
              content: { "application/json": { schema: ERROR } },
            },
          }),
    },
  };
}

const paths: Record<string, Record<string, object>> = {};
for (const r of ROUTES) (paths[r.path] ??= {})[r.method] = operation(r);

export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: `${APP_NAME.en} Dashboard API`,
    version: "1.0.0",
    description: [
      "The API behind the admin dashboard. Every answer uses the same envelope:",
      "",
      '- Success: `{ "success": true, "data": … }` (HTTP 200, or 201 when something is created).',
      '- Error: `{ "success": false, "message": "…", "code": "ERROR_CODE" }`: HTTP 400, or 401 for',
      "  sign-in problems. Branch on `code`: `message` is English, for logs (the dashboard shows its own text per code).",
      "",
      "**Signing in:** `POST /auth/login` → `accessToken` (send `Authorization: Bearer …`). With two-step verification on, the answer",
      "is a `challengeToken`: send it with the code to `POST /auth/2fa/verify`. Use **Authorize** above to try the endpoints.",
      "",
      "**Permissions:** each endpoint says what it needs. The super admin has every permission; some endpoints are super admin only.",
      "",
      "**Language:** names and texts are stored in English and Arabic (`nameEn` / `nameAr`…).",
      "",
      "**CSV:** lists marked so answer a CSV file with `?format=csv` (the same filters, every page). Every change made through this API",
      "is recorded in the audit log.",
    ].join("\n"),
  },
  servers: [{ url: "/", description: "This server" }],
  tags: [...new Set(ROUTES.map((r) => r.tag))].map((name) => ({ name })),
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "The `accessToken` from /auth/login or /auth/2fa/verify",
      },
    },
    parameters: {
      AcceptLanguage: {
        name: "Accept-Language",
        in: "header",
        required: false,
        schema: { type: "string", enum: ["en", "ar"], default: "en" },
      },
    },
    schemas: {
      Error: {
        type: "object",
        required: ["success", "message", "code"],
        properties: {
          success: { type: "boolean", example: false },
          message: { type: "string" },
          code: { type: "string" },
        },
      },
    },
  },
  paths,
};
