// End-to-end tests against a running Dashboard API and a database prepared with `npm run db:migrate`
// and `npm run db:seed` (SEED_SUPER_ADMIN_EMAIL / SEED_ADMIN_PASSWORD set, see .env.example).
//
//   API_URL=http://localhost:4010 TEST_EMAIL=<SEED_SUPER_ADMIN_EMAIL> TEST_PASSWORD=<SEED_ADMIN_PASSWORD> npm test
//
// They create data (a role, an admin, a legal version, a Company Profile document with small files in
// DOCUMENTS_DIR) and change settings back afterwards, so point them at a disposable database. Two-step verification is tested when the API has TWO_FACTOR_ENCRYPTION_KEY.
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { before, describe, test } from "node:test";

const API_URL = (process.env.API_URL || "http://localhost:4010").replace(/\/$/, "");
const EMAIL = process.env.TEST_EMAIL || "owner@example.com";
const PASSWORD = process.env.TEST_PASSWORD || "";
if (!PASSWORD) throw new Error("Set TEST_PASSWORD (the super admin's password, SEED_ADMIN_PASSWORD when seeding)");

async function call(method, path, { token, body, lang = "en" } = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: { "Content-Type": "application/json", "Accept-Language": lang, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const type = res.headers.get("content-type") ?? "";
  return { status: res.status, type, body: type.includes("json") ? await res.json() : await res.text() };
}

const expectError = (res, status, code) => {
  assert.equal(res.status, status, JSON.stringify(res.body));
  assert.equal(res.body.success, false);
  assert.equal(res.body.code, code, JSON.stringify(res.body));
};
const data = (res, status = 200) => {
  assert.equal(res.status, status, JSON.stringify(res.body));
  assert.equal(res.body.success, true, JSON.stringify(res.body));
  return res.body.data;
};

async function login(email, password) {
  return data(await call("POST", "/api/v1/auth/login", { body: { email, password } }));
}

// RFC 6238 code for a Base32 secret (what an authenticator app shows)
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function totp(secret) {
  let bits = 0, value = 0;
  const bytes = [];
  for (const ch of secret.replace(/=+$/, "")) {
    value = (value << 5) | B32.indexOf(ch);
    bits += 5;
    if (bits >= 8) { bytes.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const h = createHmac("sha1", Buffer.from(bytes)).update(counter).digest();
  const o = h[h.length - 1] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, "0");
}

const unique = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
let token;

before(async () => {
  const signedIn = await login(EMAIL, PASSWORD);
  assert.ok(signedIn.accessToken, "the test account must not have two-step verification on");
  token = signedIn.accessToken;
});

describe("basics", () => {
  test("health answers with the database", async () => {
    assert.deepEqual(data(await call("GET", "/api/v1/health")), { status: "ok", database: "ok" });
  });

  test("unknown routes answer ROUTE_NOT_FOUND in the envelope", async () => {
    expectError(await call("POST", "/api/v1/nope"), 400, "ROUTE_NOT_FOUND");
  });

  test("no token is a 401 AUTH_REQUIRED", async () => {
    expectError(await call("GET", "/api/v1/auth/me"), 401, "AUTH_REQUIRED");
  });

  test("security headers are set", async () => {
    const res = await fetch(`${API_URL}/api/v1/health`);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.match(res.headers.get("content-security-policy") ?? "", /default-src 'none'/);
  });
});

describe("auth", () => {
  test("my account: your own job title and phone", async () => {
    const before = data(await call("GET", "/api/v1/auth/me", { token }));
    expectError(await call("PATCH", "/api/v1/auth/me", { token, body: { phone: "call me" } }), 400, "VALIDATION_ERROR");
    const after = data(await call("PATCH", "/api/v1/auth/me", { token, body: { titleEn: "General Manager", phone: "+974 5555 0000" } }));
    assert.deepEqual([after.titleEn, after.phone, after.email], ["General Manager", "+974 5555 0000", before.email]);
    data(await call("PATCH", "/api/v1/auth/me", { token, body: { titleEn: before.titleEn, phone: before.phone } }));
  });

  test("a wrong password and an unknown email answer the same", async () => {
    expectError(await call("POST", "/api/v1/auth/login", { body: { email: EMAIL, password: "Wrong-123!" } }), 400, "INVALID_CREDENTIALS");
    expectError(await call("POST", "/api/v1/auth/login", { body: { email: `ghost.${unique()}@example.com`, password: "Wrong-123!" } }), 400, "INVALID_CREDENTIALS");
  });

  test("me: the super admin with every permission", async () => {
    const me = data(await call("GET", "/api/v1/auth/me", { token }));
    assert.equal(me.email, EMAIL);
    assert.ok(me.permissions.includes("users.view"));
    assert.ok(me.permissions.includes("auditLog.view"));
  });

});

describe("roles, admins and permissions", () => {
  let roleId, adminEmail, adminToken;
  const adminPassword = "Admin-Pass-123!";

  test("a role with only users.view, and an admin with it", async () => {
    const role = data(await call("POST", "/api/v1/roles", { token, body: { nameEn: `Viewer ${unique()}`, nameAr: "مشاهد" } }), 201);
    roleId = role.id;
    const perms = data(await call("GET", "/api/v1/permissions", { token }));
    data(await call("PUT", "/api/v1/permissions", { token, body: { matrix: { ...perms.matrix, [roleId]: ["users.view"] } } }));
    adminEmail = `viewer.${unique()}@example.com`;
    data(await call("POST", "/api/v1/users/add", { token, body: { name: "Test Viewer", email: adminEmail, roleId, password: adminPassword } }), 201);
    adminToken = (await login(adminEmail, adminPassword)).accessToken;
    assert.ok(adminToken);
  });

  test("the admin can do what the role allows, and nothing else", async () => {
    data(await call("GET", "/api/v1/users", { token: adminToken }));
    expectError(await call("GET", "/api/v1/settings", { token: adminToken }), 400, "PERMISSION_DENIED");
    expectError(await call("POST", "/api/v1/roles", { token: adminToken, body: { nameEn: "X", nameAr: "س" } }), 400, "PERMISSION_DENIED");
    expectError(await call("GET", "/api/v1/jobs", { token: adminToken }), 400, "PERMISSION_DENIED");
    // Every CSV download needs the Export permission
    expectError(await call("GET", "/api/v1/users?format=csv", { token: adminToken }), 400, "PERMISSION_DENIED");
  });

  test("the changes are in the audit log", async () => {
    const log = data(await call("GET", `/api/v1/audit-log?search=${encodeURIComponent(adminEmail)}`, { token }));
    assert.ok(log.items.some((r) => r.action === "user.add"), JSON.stringify(log.items.map((r) => r.action)));
    const actions = data(await call("GET", "/api/v1/audit-log/actions", { token }));
    assert.ok(actions.items.includes("role.create"));
    // In the prototype's areas, with who did it and their role
    const team = data(await call("GET", `/api/v1/audit-log?area=team&search=${encodeURIComponent(adminEmail)}`, { token }));
    assert.ok(team.items.length && team.items.every((r) => r.area === "team"));
    assert.equal(typeof team.items[0].by.role, "string");
    assert.equal(data(await call("GET", `/api/v1/audit-log?area=media&search=${encodeURIComponent(adminEmail)}`, { token })).total, 0);
    expectError(await call("GET", "/api/v1/audit-log?area=nope", { token }), 400, "VALIDATION_ERROR");
    assert.ok(data(await call("GET", "/api/v1/audit-log/people", { token })).items.some((p) => p.id === team.items[0].by.id));
  });

  test("admins as CSV", async () => {
    const csv = await call("GET", "/api/v1/users?format=csv", { token });
    assert.equal(csv.status, 200);
    assert.match(csv.type, /text\/csv/);
    assert.ok(csv.body.includes(adminEmail));
  });

  test("an admin's Arabic name, job title and phone; removed from the team, signed out, address free again", async () => {
    const list = data(await call("GET", `/api/v1/users?search=${encodeURIComponent(adminEmail)}`, { token }));
    const id = list.items[0].id;
    expectError(await call("PATCH", `/api/v1/users/${id}`, { token, body: { phone: "call me" } }), 400, "VALIDATION_ERROR");
    const edited = data(await call("PATCH", `/api/v1/users/${id}`, { token, body: { nameAr: "مشاهد تجريبي", titleEn: "Viewer", titleAr: "مشاهد", phone: "+974 5555 1234" } }));
    assert.deepEqual([edited.nameAr, edited.title, edited.phone, edited.openRequests], ["مشاهد تجريبي", "Viewer", "+974 5555 1234", 0]);
    assert.equal(data(await call("GET", `/api/v1/users?search=${encodeURIComponent(adminEmail)}`, { token: adminToken })).items[0].titleAr, "مشاهد");

    const me = data(await call("GET", "/api/v1/auth/me", { token }));
    expectError(await call("DELETE", `/api/v1/users/${me.id ?? me.user?.id}`, { token }), 400, "ACTION_NOT_ALLOWED");
    expectError(await call("DELETE", `/api/v1/users/${id}`, { token: adminToken }), 400, "PERMISSION_DENIED");
    assert.deepEqual(data(await call("DELETE", `/api/v1/users/${id}`, { token })), { removed: true, unassigned: 0 });
    // Gone from the list, signed out, can't sign in; the address can be used again
    assert.equal(data(await call("GET", `/api/v1/users?search=${encodeURIComponent(adminEmail)}`, { token })).total, 0);
    assert.equal((await call("GET", "/api/v1/users", { token: adminToken })).status, 401);
    expectError(await call("POST", "/api/v1/auth/login", { body: { email: adminEmail, password: adminPassword } }), 400, "INVALID_CREDENTIALS");
    const again = data(await call("POST", "/api/v1/users/add", { token, body: { name: "Again", email: adminEmail, roleId, password: adminPassword } }), 201);
    data(await call("DELETE", `/api/v1/users/${again.id}`, { token }));
    expectError(await call("PATCH", `/api/v1/users/${again.id}`, { token, body: { name: "Back" } }), 400, "USER_NOT_FOUND");
    // With nobody left on it, the test role can go
    data(await call("DELETE", `/api/v1/roles/${roleId}`, { token }));
  });
});

describe("members", () => {
  test("the list, the groups and the CSV", async () => {
    const page = data(await call("GET", "/api/v1/members?page=1&pageSize=5&status=active", { token }));
    assert.ok(Array.isArray(page.items));
    assert.equal(typeof page.total, "number");
    const groups = data(await call("GET", "/api/v1/members/segments", { token }));
    assert.equal(typeof groups.inactive, "number");
    assert.equal(typeof groups.new, "number");
    const csv = await call("GET", "/api/v1/members?format=csv", { token });
    assert.match(csv.type, /text\/csv/);
  });

  test("the Clients views, sorts and summary", async () => {
    const summary = data(await call("GET", "/api/v1/members/website-summary", { token }));
    for (const key of ["all", "active", "locked", "disabled"]) assert.equal(typeof summary.counts[key], "number");
    assert.equal(summary.total, summary.counts.all);
    const locked = data(await call("GET", "/api/v1/members?account=locked&sortBy=requests&sortDir=desc", { token }));
    assert.ok(locked.items.every((m) => m.locked && m.status === "active"));
    const active = data(await call("GET", "/api/v1/members?account=active&sortBy=lastLogin&pageSize=5", { token }));
    assert.ok(active.items.every((m) => !m.locked && m.status === "active" && (m.locale === "en" || m.locale === "ar")));
    expectError(await call("DELETE", "/api/v1/members/00000000-0000-4000-8000-000000000000", { token }), 400, "MEMBER_NOT_FOUND");
  });

  test("an unknown member", async () => {
    expectError(await call("GET", "/api/v1/members/00000000-0000-4000-8000-000000000000", { token }), 400, "MEMBER_NOT_FOUND");
  });
});

describe("inquiries", () => {
  test("the list with counts per status, the menu count, the options and the CSV", async () => {
    const page = data(await call("GET", "/api/v1/inquiries?pageSize=5", { token }));
    assert.ok(Array.isArray(page.items));
    for (const key of ["all", "new", "contacted", "scheduled", "closed"]) assert.equal(typeof page.counts[key], "number");
    assert.equal(page.total, page.counts.all);
    const fresh = data(await call("GET", "/api/v1/inquiries?stage=new&kind=viewing&assignee=none", { token }));
    assert.ok(fresh.items.every((q) => q.stage === "new" && q.kind === "viewing" && !q.assignee));
    assert.equal(typeof data(await call("GET", "/api/v1/inquiries/summary", { token })).new, "number");
    const options = data(await call("GET", "/api/v1/inquiries/options", { token }));
    assert.ok(options.team.length > 0 && Array.isArray(options.listings));
    assert.match((await call("GET", "/api/v1/inquiries?format=csv", { token })).type, /text\/csv/);
    expectError(await call("GET", "/api/v1/inquiries?stage=won", { token }), 400, "VALIDATION_ERROR");
  });

  test("an unknown inquiry", async () => {
    expectError(await call("GET", "/api/v1/inquiries/00000000-0000-4000-8000-000000000000", { token }), 400, "INQUIRY_NOT_FOUND");
  });

  // Changes a request that is still new (send one from the website first, or run the website tests)
  test("contacted, booked, closed and reopened, with notes, assignment and history", async (t) => {
    const [q] = data(await call("GET", "/api/v1/inquiries?stage=new&pageSize=1", { token })).items;
    if (!q) return t.skip("no new request to work on");
    const me = data(await call("GET", "/api/v1/auth/me", { token }));
    const url = `/api/v1/inquiries/${q.id}`;

    let d = data(await call("POST", `${url}/contacted`, { token }));
    assert.equal(d.stage, "contacted");
    assert.equal(d.assignee.id, me.id);
    assert.ok(d.firstReplyAt);
    expectError(await call("POST", `${url}/contacted`, { token }), 400, "ACTION_NOT_ALLOWED");

    expectError(await call("POST", `${url}/schedule`, { token, body: { date: "2020-01-01", slot: "morning", withId: me.id } }), 400, "DATE_IN_PAST");
    const date = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
    d = data(await call("POST", `${url}/schedule`, { token, body: { date, slot: "evening", time: "17:30", withId: me.id, note: "Bring the keys" } }));
    assert.equal(d.stage, "scheduled");
    assert.deepEqual([d.schedule.date, d.schedule.slot, d.schedule.time, d.schedule.with.id], [date, "evening", "17:30", me.id]);
    assert.equal(d.notes.at(-1).body, "Bring the keys");

    d = data(await call("PUT", `${url}/assignee`, { token, body: { userId: null } }));
    assert.equal(d.assignee, null);
    d = data(await call("POST", `${url}/notes`, { token, body: { body: "Called, no answer" } }));
    assert.equal(d.notes.length, 2);
    expectError(await call("POST", `${url}/notes`, { token, body: { body: "  " } }), 400, "VALIDATION_ERROR");

    expectError(await call("POST", `${url}/close`, { token, body: { outcome: "won" } }), 400, "LIST_CHOICE_INVALID");
    d = data(await call("POST", `${url}/close`, { token, body: { outcome: "done" } }));
    assert.deepEqual([d.stage, d.outcome], ["closed", "done"]);
    expectError(await call("POST", `${url}/schedule`, { token, body: { date, slot: "morning", withId: me.id } }), 400, "ACTION_NOT_ALLOWED");
    d = data(await call("POST", `${url}/reopen`, { token }));
    assert.deepEqual([d.stage, d.outcome], ["scheduled", null]);

    assert.deepEqual(
      d.history.map((h) => h.type),
      ["reopened", "closed", "note", "unassigned", "scheduled", "assigned", "contacted", "received"],
    );
  });
});

describe("properties", () => {
  test("projects with occupancy; a unit added, changed and deleted", async () => {
    const projects = data(await call("GET", "/api/v1/properties/projects", { token })).items;
    assert.ok(projects.length > 0);
    const p = projects[0];
    assert.equal(typeof p.occupied, "number");
    expectError(await call("PATCH", `/api/v1/properties/projects/${p.id}`, { token, body: { mix: [{ kind: "villas", total: 1, occupied: 2 }] } }), 400, "VALIDATION_ERROR");

    const code = `T-${unique()}`.toUpperCase();
    const unit = data(await call("POST", "/api/v1/properties/units", { token, body: { projectId: p.id, code, type: "retail", sizeSqm: 50, rentMonthly: 17000 } }), 201);
    assert.equal(unit.status, "available");
    expectError(await call("POST", "/api/v1/properties/units", { token, body: { projectId: p.id, code: code.toLowerCase(), type: "retail" } }), 400, "UNIT_CODE_EXISTS");
    assert.equal(data(await call("PATCH", `/api/v1/properties/units/${unit.id}`, { token, body: { status: "reserved" } })).status, "reserved");
    const found = data(await call("GET", `/api/v1/properties/units?search=${code}&status=reserved`, { token }));
    assert.equal(found.total, 1);
    data(await call("DELETE", `/api/v1/properties/units/${unit.id}`, { token }));
    expectError(await call("PATCH", `/api/v1/properties/units/${unit.id}`, { token, body: { status: "available" } }), 400, "UNIT_NOT_FOUND");
  });

  test("a website listing: added hidden, edited, deleted", async () => {
    const slug = `test-${unique()}`;
    const l = data(await call("POST", "/api/v1/website/listings", { token, body: { slug, nameEn: "Test Tower", nameAr: "برج تجريبي" } }), 201);
    assert.equal(l.isVisible, false);
    expectError(await call("POST", "/api/v1/website/listings", { token, body: { slug, nameEn: "Again", nameAr: "مرة أخرى" } }), 400, "LISTING_SLUG_EXISTS");
    expectError(await call("PATCH", `/api/v1/website/listings/${l.id}`, { token, body: { bedsMin: 4, bedsMax: 2 } }), 400, "VALIDATION_ERROR");
    const edited = data(await call("PATCH", `/api/v1/website/listings/${l.id}`, { token, body: { rentFrom: 9000, purposes: ["rent"], photos: [{ src: "/img/int1.webp" }] } }));
    assert.equal(edited.rentFrom, 9000);
    assert.match(edited.photos[0].preview, /^https?:\/\/.+\/img\/int1\.webp$/);
    // Can't show until it's complete; a copy starts hidden with a free address
    expectError(await call("PATCH", `/api/v1/website/listings/${l.id}`, { token, body: { isVisible: true } }), 400, "LISTING_INCOMPLETE");
    const copy = data(await call("POST", `/api/v1/website/listings/${l.id}/duplicate`, { token }), 201);
    assert.equal(copy.slug, `${slug}-copy`);
    assert.equal(copy.isVisible, false);
    assert.equal(copy.rentFrom, 9000);
    assert.equal(copy.nameEn, "Copy of Test Tower");
    assert.equal(typeof copy.requests.last90Days, "number");
    data(await call("DELETE", `/api/v1/website/listings/${copy.id}`, { token }));
    data(await call("DELETE", `/api/v1/website/listings/${l.id}`, { token }));
    expectError(await call("GET", `/api/v1/website/listings/${l.id}`, { token }), 400, "LISTING_NOT_FOUND");
  });
});

describe("website sections", () => {
  test("a section saved unchanged and with a mistake; its history", async () => {
    const about = data(await call("GET", "/api/v1/website/sections/about", { token }));
    const saved = data(await call("PUT", "/api/v1/website/sections/about", { token, body: { data: about.data } }));
    assert.deepEqual(saved.data, about.data);
    expectError(await call("PUT", "/api/v1/website/sections/about", { token, body: { data: { ...about.data, year: 1800 } } }), 400, "VALIDATION_ERROR");
    expectError(await call("PUT", "/api/v1/website/sections/about", { token, body: { data: { ...about.data, values: [] } } }), 400, "VALIDATION_ERROR");
    // About's text: as many paragraphs as wanted, at least one, each in both languages
    const many = Array.from({ length: 5 }, (_, i) => ({ text: { en: `Paragraph ${i + 1}`, ar: `الفقرة ${i + 1}` } }));
    assert.equal(data(await call("PUT", "/api/v1/website/sections/about", { token, body: { data: { ...about.data, paragraphs: many } } })).data.paragraphs.length, 5);
    expectError(await call("PUT", "/api/v1/website/sections/about", { token, body: { data: { ...about.data, paragraphs: [] } } }), 400, "VALIDATION_ERROR");
    expectError(await call("PUT", "/api/v1/website/sections/about", { token, body: { data: { ...about.data, paragraphs: [{ text: { en: "Only English", ar: "" } }] } } }), 400, "VALIDATION_ERROR");
    await call("PUT", "/api/v1/website/sections/about", { token, body: { data: about.data } });
    expectError(await call("GET", "/api/v1/website/sections/nope", { token }), 400, "SECTION_NOT_FOUND");
    const history = data(await call("GET", "/api/v1/website/sections/about/history", { token }));
    assert.ok(history.length >= 1);
  });

  test("contact hours: an open day needs a start before its end", async () => {
    const contact = data(await call("GET", "/api/v1/website/sections/contact", { token }));
    const hours = contact.data.hours.map((h, i) => (i === 0 ? { ...h, open: true, from: "18:00", to: "09:00" } : h));
    expectError(await call("PUT", "/api/v1/website/sections/contact", { token, body: { data: { ...contact.data, hours } } }), 400, "VALIDATION_ERROR");
  });

  test("a list item added, hidden, ordered and deleted", async () => {
    const before = data(await call("GET", "/api/v1/website/items/partners", { token }));
    const item = data(
      await call("POST", "/api/v1/website/items/partners", { token, body: { data: { name: { en: "Test partner", ar: "شريك" }, type: "sponsor", url: "", logo: "" } } }),
      201,
    );
    expectError(await call("POST", "/api/v1/website/items/partners", { token, body: { data: { name: { en: "X", ar: "" }, type: "sponsor", url: "", logo: "" } } }), 400, "VALIDATION_ERROR");
    assert.equal(data(await call("PATCH", `/api/v1/website/items/partners/${item.id}`, { token, body: { isVisible: false } })).isVisible, false);
    const ids = [item.id, ...before.map((x) => x.id)];
    assert.equal(data(await call("PUT", "/api/v1/website/items/partners/order", { token, body: { ids } }))[0].id, item.id);
    data(await call("DELETE", `/api/v1/website/items/partners/${item.id}`, { token }));
    data(await call("PUT", "/api/v1/website/items/partners/order", { token, body: { ids: before.map((x) => x.id) } }));
    expectError(await call("GET", "/api/v1/website/items/nope", { token }), 400, "SECTION_NOT_FOUND");
  });
});

describe("drop-down lists", () => {
  test("a choice added, turned off and removed; used choices stay; records only take choices that are on", async () => {
    const lists = data(await call("GET", "/api/v1/lists", { token }));
    assert.ok(lists.ptype.some((i) => i.code === "apartment" && typeof i.used === "number"), "run the seeds: the lists are filled");
    assert.equal(lists.interest[0].used, null);
    const before = lists.amen.map(({ code, en, ar, isActive }) => ({ code, en, ar, isActive }));
    const save = (items) => call("PUT", "/api/v1/lists/amen", { token, body: { items } });

    expectError(await save([...before, { en: "Rooftop", ar: "" }]), 400, "VALIDATION_ERROR");
    expectError(await save(before.map((i) => ({ ...i, isActive: false }))), 400, "VALIDATION_ERROR");
    const added = data(await save([...before, { en: "Rooftop terrace", ar: "تراس" }]));
    const choice = added.at(-1);
    assert.deepEqual([choice.code, choice.used], ["rooftopterrace", 0]);

    // A record can't take a choice that's turned off, nor one that isn't in the list
    data(await save([...before, { ...choice, isActive: false }]));
    const l = data(await call("POST", "/api/v1/website/listings", { token, body: { slug: `test-${unique()}`, nameEn: "Test Lists", nameAr: "قوائم" } }), 201);
    expectError(await call("PATCH", `/api/v1/website/listings/${l.id}`, { token, body: { amenities: [choice.code] } }), 400, "LIST_CHOICE_INVALID");
    expectError(await call("PATCH", `/api/v1/website/listings/${l.id}`, { token, body: { location: "nowhere" } }), 400, "LIST_CHOICE_INVALID");

    // Used: can't be removed, only turned off
    data(await save([...before, { ...choice, isActive: true }]));
    data(await call("PATCH", `/api/v1/website/listings/${l.id}`, { token, body: { amenities: [choice.code] } }));
    expectError(await save(before), 400, "LIST_ITEM_IN_USE");
    data(await call("DELETE", `/api/v1/website/listings/${l.id}`, { token }));
    assert.deepEqual(data(await save(before)).map((i) => i.code), before.map((i) => i.code));
    expectError(await call("PUT", "/api/v1/lists/nope", { token, body: { items: before } }), 400, "LIST_NOT_FOUND");
  });
});

describe("saved gallery", () => {
  // A 1×1 PNG (enlarged to 200 px when stored)
  const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  async function send(path, fields) {
    const form = new FormData();
    for (const [k, v] of Object.entries(fields)) {
      if (v instanceof Blob) form.set(k, v, "test photo.png");
      else form.set(k, v);
    }
    const res = await fetch(`${API_URL}${path}`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form });
    return { status: res.status, body: await res.json() };
  }
  const item = (media) => ({ data: { media, title: { en: "Test", ar: "تجربة" }, album: "events" }, isVisible: false });

  test("a photo uploaded, used, replaced everywhere and deleted once unused; a video link; the website's own photos", async () => {
    const all = data(await call("GET", "/api/v1/website/media", { token }));
    const site = all.find((m) => m.origin === "site");
    assert.ok(site, "run the seeds: the website's photos are in the Saved Gallery");
    expectError(await call("DELETE", `/api/v1/website/media/${site.id}`, { token }), 400, "MEDIA_SITE_PHOTO");
    assert.ok(all.some((m) => m.type === "file"), "the Company Profiles documents are listed as files");

    expectError(await send("/api/v1/website/media", { file: new Blob(["not a picture"]) }), 400, "FILE_NOT_IMAGE");
    const photo = data(await send("/api/v1/website/media", { file: new Blob([PNG]) }), 201);
    assert.deepEqual([photo.type, photo.origin, photo.used, photo.altEn], ["photo", "upload", 0, "test photo"]);
    assert.equal(photo.width, 200);

    // Used by a gallery item (by its small copy) and as a video's cover
    const shown = data(await call("POST", "/api/v1/website/items/gallery", { token, body: item({ type: "photo", src: photo.src, thumb: photo.thumb }) }), 201);
    const link = `https://www.youtube.com/watch?v=${unique()}`;
    expectError(await call("POST", "/api/v1/website/media/video", { token, body: { url: "https://example.com/v", altEn: "V", altAr: "ف" } }), 400, "VALIDATION_ERROR");
    const video = data(await call("POST", "/api/v1/website/media/video", { token, body: { url: link, altEn: "Test video", altAr: "فيديو", poster: photo.src } }), 201);
    expectError(await call("POST", "/api/v1/website/media/video", { token, body: { url: link, altEn: "Again", altAr: "مرة" } }), 400, "MEDIA_VIDEO_EXISTS");
    const used = data(await call("GET", `/api/v1/website/media/${photo.id}`, { token }));
    assert.deepEqual(used.uses.map((u) => u.area).sort(), ["item", "video"]);
    expectError(await call("DELETE", `/api/v1/website/media/${photo.id}`, { token }), 400, "MEDIA_IN_USE");

    // Replaced: the gallery item and the video's cover show the new picture
    const replaced = data(await send(`/api/v1/website/media/${photo.id}/file`, { file: new Blob([PNG]) }));
    assert.notEqual(replaced.src, photo.src);
    assert.equal(replaced.used, 2);
    const items = data(await call("GET", "/api/v1/website/items/gallery", { token }));
    assert.deepEqual(items.find((x) => x.id === shown.id).data.media, { type: "photo", src: replaced.src, thumb: replaced.thumb });
    assert.equal(data(await call("GET", `/api/v1/website/media/${video.id}`, { token })).src, replaced.src);

    // A video's new link goes to the gallery items showing it
    const clip = data(await call("POST", "/api/v1/website/items/gallery", { token, body: item({ type: "video", src: replaced.src, url: link }) }), 201);
    const moved = `${link}x`;
    assert.equal(data(await call("PATCH", `/api/v1/website/media/${video.id}`, { token, body: { url: moved, poster: "" } })).url, moved);
    assert.equal(data(await call("GET", "/api/v1/website/items/gallery", { token })).find((x) => x.id === clip.id).data.media.url, moved);
    expectError(await call("PATCH", `/api/v1/website/media/${photo.id}`, { token, body: { url: moved } }), 400, "VALIDATION_ERROR");

    // Unused again: both can be deleted
    for (const x of [shown, clip]) data(await call("DELETE", `/api/v1/website/items/gallery/${x.id}`, { token }));
    data(await call("DELETE", `/api/v1/website/media/${video.id}`, { token }));
    data(await call("DELETE", `/api/v1/website/media/${photo.id}`, { token }));
    expectError(await call("GET", `/api/v1/website/media/${photo.id}`, { token }), 400, "MEDIA_NOT_FOUND");
  });

  test("a picture uploaded for a website section, and a video link on Photos and Videos, are added to the gallery", async () => {
    const section = data(await call("GET", "/api/v1/website/sections/gallery-head", { token }));
    const pic = data(await send("/api/v1/attachments", { ownerType: "site", ownerId: section.id, purpose: "picture", file: new Blob([PNG]) }), 201);
    const added = data(await call("GET", "/api/v1/website/media", { token })).find((m) => m.src === pic.url);
    assert.ok(added, "in the Saved Gallery");
    assert.equal(added.origin, "upload");

    // So is a video link added on Photos and Videos, titled like the item
    const link = `https://vimeo.com/${unique()}`;
    const clip = data(await call("POST", "/api/v1/website/items/gallery", { token, body: item({ type: "video", src: pic.url, url: link }) }), 201);
    const video = data(await call("GET", "/api/v1/website/media", { token })).find((m) => m.url === link);
    assert.deepEqual([video?.type, video?.altEn, video?.src], ["video", "Test", pic.url]);
    data(await call("DELETE", `/api/v1/website/items/gallery/${clip.id}`, { token }));
    data(await call("DELETE", `/api/v1/website/media/${video.id}`, { token }));
    data(await call("DELETE", `/api/v1/website/media/${added.id}`, { token }));
  });
});

describe("blog", () => {
  test("an article added, featured, hidden and deleted; one article stays featured", async () => {
    const before = data(await call("GET", "/api/v1/website/articles", { token }));
    const body = { category: "projects", titleEn: `Test article ${unique()}`, titleAr: "مقال تجريبي", excerptEn: "Short", excerptAr: "قصير", bodyEn: "## Hello\n\nText", bodyAr: "نص" };
    expectError(await call("POST", "/api/v1/website/articles", { token, body: { ...body, category: "sports" } }), 400, "LIST_CHOICE_INVALID");
    const a = data(await call("POST", "/api/v1/website/articles", { token, body: { ...body, isFeatured: true } }), 201);
    assert.match(a.slug, /^test-article-/);
    assert.equal(a.isFeatured, true);
    const list = data(await call("GET", "/api/v1/website/articles", { token }));
    assert.equal(list.filter((x) => x.isFeatured).length, 1);
    assert.equal(list[0].id, a.id);
    assert.equal(data(await call("PATCH", `/api/v1/website/articles/${a.id}`, { token, body: { isVisible: false, readMinutes: 5 } })).readMinutes, 5);
    data(await call("DELETE", `/api/v1/website/articles/${a.id}`, { token }));
    expectError(await call("GET", `/api/v1/website/articles/${a.id}`, { token }), 400, "ARTICLE_NOT_FOUND");
    // The one featured before is featured again when it was the newest shown
    const after = data(await call("GET", "/api/v1/website/articles", { token }));
    assert.equal(after.length, before.length);
    assert.equal(after.filter((x) => x.isFeatured).length, before.length ? 1 : 0);
  });
});

describe("company profiles", () => {
  // Multipart: a file and, when adding, the fields as JSON
  async function upload(method, path, { name, body, data }) {
    const form = new FormData();
    form.set("file", new Blob([body]), name);
    if (data) form.set("data", JSON.stringify(data));
    const res = await fetch(`${API_URL}${path}`, { method, headers: { Authorization: `Bearer ${token}` }, body: form });
    return { status: res.status, body: await res.json() };
  }

  test("a document added, edited, its file replaced, ordered and deleted; the downloads and their CSV", async () => {
    const fields = { titleEn: `Test brochure ${unique()}`, titleAr: "كتيب تجريبي", descriptionEn: "A test", descriptionAr: "تجربة" };
    // Only PDF, Word or text, judged by the contents
    expectError(await upload("POST", "/api/v1/website/documents", { name: "x.pdf", body: new Uint8Array([0, 1, 2, 3, 0, 9]), data: fields }), 400, "FILE_TYPE_NOT_ALLOWED");
    const doc = data(await upload("POST", "/api/v1/website/documents", { name: "Test brochure.txt", body: "Hello", data: fields }), 201);
    assert.equal(doc.file.type, "TXT");
    assert.equal(doc.file.size, 5);
    assert.equal(doc.isActive, true);

    const edited = data(await call("PATCH", `/api/v1/website/documents/${doc.id}`, { token, body: { isActive: false, shortEn: "Brochure" } }));
    assert.deepEqual([edited.isActive, edited.short], [false, "Brochure"]);
    const pdf = "%PDF-1.4\n1 0 obj << /Type /Page >> endobj\n2 0 obj << /Type /Page >> endobj\n3 0 obj << /Type /Pages >> endobj\n%%EOF";
    const replaced = data(await upload("POST", `/api/v1/website/documents/${doc.id}/file`, { name: "brochure v2.pdf", body: pdf }));
    assert.deepEqual([replaced.file.type, replaced.file.pages], ["PDF", 2]);
    // Named after the upload (prefixed with the document when another one already uses that name)
    assert.match(replaced.file.name, /brochure-v2\.pdf$/);

    const list = data(await call("GET", "/api/v1/website/documents", { token }));
    const ids = list.map((d) => d.id);
    const reordered = data(await call("PUT", "/api/v1/website/documents/order", { token, body: { ids: [doc.id, ...ids.filter((id) => id !== doc.id)] } }));
    assert.equal(reordered[0].id, doc.id);
    data(await call("PUT", "/api/v1/website/documents/order", { token, body: { ids } }));

    data(await call("DELETE", `/api/v1/website/documents/${doc.id}`, { token }));
    assert.ok(!data(await call("GET", "/api/v1/website/documents", { token })).some((d) => d.id === doc.id));
    expectError(await call("PATCH", `/api/v1/website/documents/${doc.id}`, { token, body: { isActive: true } }), 400, "DOCUMENT_NOT_FOUND");

    const downloads = data(await call("GET", "/api/v1/website/documents/downloads?pageSize=5", { token }));
    assert.equal(typeof downloads.total, "number");
    if (downloads.items[0]) assert.ok(Array.isArray(data(await call("GET", `/api/v1/website/documents/downloads/${downloads.items[0].id}`, { token })).others));
    assert.match((await call("GET", "/api/v1/website/documents/downloads?format=csv", { token })).type, /text\/csv/);
  });
});

describe("super admin", () => {
  test("maintenance mode on and off", async () => {
    const on = data(await call("PUT", "/api/v1/maintenance", { token, body: { enabled: true, messageEn: "Back soon", messageAr: "نعود قريبًا" } }));
    assert.equal(on.active, true);
    const off = data(await call("PUT", "/api/v1/maintenance", { token, body: { enabled: false } }));
    assert.equal(off.active, false);
  });

  test("a new Terms of use version", async () => {
    const before = data(await call("GET", "/api/v1/legal", { token })).items.find((d) => d.kind === "terms");
    const next = (before.current?.version ?? 0) + 1;
    const doc = data(
      await call("POST", "/api/v1/legal/terms", { token, body: { titleEn: "Terms of use", titleAr: "شروط الاستخدام", bodyEn: `Test ${unique()}`, bodyAr: "نص", requiresAcceptance: false } }),
      201,
    );
    assert.equal(doc.version, next);
    assert.equal(data(await call("GET", `/api/v1/legal/terms/${next}`, { token })).version, next);
  });

  test("background jobs: list and run one", async () => {
    const jobs = data(await call("GET", "/api/v1/jobs", { token }));
    assert.ok(jobs.items.some((j) => j.name === "error-log-cleanup"));
    const run = data(await call("POST", "/api/v1/jobs/error-log-cleanup", { token }));
    assert.equal(run.status, "succeeded", JSON.stringify(run));
    expectError(await call("POST", "/api/v1/jobs/nope", { token }), 400, "JOB_NOT_FOUND");
  });

  test("settings round trip", async () => {
    const s = data(await call("GET", "/api/v1/settings", { token }));
    const saved = data(await call("PUT", "/api/v1/settings", { token, body: { ...s, sessionTimeoutMinutes: 45 } }));
    assert.equal(saved.sessionTimeoutMinutes, 45);
    data(await call("PUT", "/api/v1/settings", { token, body: s }));
  });
});

describe("two-step verification", () => {
  test("set up, sign in with a backup code, turn off", async (t) => {
    const setup = await call("POST", "/api/v1/auth/2fa/setup", { token });
    if (setup.body.code === "TWO_FACTOR_UNAVAILABLE") return t.skip("TWO_FACTOR_ENCRYPTION_KEY isn't set on the API");
    const { secret } = data(setup);
    expectError(await call("POST", "/api/v1/auth/2fa/enable", { token, body: { code: "000000" } }), 400, "TWO_FACTOR_CODE_INVALID");
    const { backupCodes } = data(await call("POST", "/api/v1/auth/2fa/enable", { token, body: { code: totp(secret) } }));
    assert.equal(backupCodes.length, 10);
    try {
      const challenge = await login(EMAIL, PASSWORD);
      assert.equal(challenge.twoFactorRequired, true);
      assert.equal(challenge.accessToken, undefined);
      const signedIn = data(await call("POST", "/api/v1/auth/2fa/verify", { body: { challengeToken: challenge.challengeToken, code: backupCodes[0] } }));
      assert.ok(signedIn.accessToken);
      token = signedIn.accessToken;
      // a backup code works once
      const again = await login(EMAIL, PASSWORD);
      expectError(await call("POST", "/api/v1/auth/2fa/verify", { body: { challengeToken: again.challengeToken, code: backupCodes[0] } }), 400, "TWO_FACTOR_CODE_INVALID");
    } finally {
      data(await call("POST", "/api/v1/auth/2fa/disable", { token, body: { password: PASSWORD } }));
    }
    assert.ok((await login(EMAIL, PASSWORD)).accessToken);
  });
});

describe("docs", () => {
  test("the OpenAPI spec lists the routes (when API_DOCS is on)", async (t) => {
    const res = await call("GET", "/api/openapi.json");
    if (res.body?.code === "NOT_FOUND") return t.skip("API_DOCS is off");
    assert.ok(res.body.paths["/api/v1/users"]);
  });
});
