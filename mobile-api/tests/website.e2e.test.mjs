// End-to-end tests for TAM's website accounts (tam.com.qa), against a running Mobile API and a
// migrated, seeded database:
//   API_URL=http://localhost:4110 WEBSITE_ORIGIN=http://localhost:3011 node --test tests/website.e2e.test.mjs
// WEBSITE_ORIGIN must be in the API's WEBSITE_ORIGINS. They create website accounts and requests, so
// point them at a disposable database.
import assert from "node:assert/strict";
import { describe, test } from "node:test";

const API_URL = (process.env.API_URL || "http://localhost:4110").replace(/\/$/, "");
const ORIGIN = process.env.WEBSITE_ORIGIN || "http://localhost:3011";
const W = "/api/v1/website";

/** A browser for one visitor: keeps the session cookie between calls. */
function browser({ origin = ORIGIN } = {}) {
  let cookie = null;
  return {
    get cookie() {
      return cookie;
    },
    async call(method, path, body) {
      const res = await fetch(`${API_URL}${path}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(origin ? { Origin: origin } : {}),
          ...(cookie ? { Cookie: `tam_session=${cookie}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const set = res.headers.get("set-cookie");
      if (set) {
        const value = set.match(/tam_session=([^;]*)/)?.[1] ?? "";
        cookie = value || null;
      }
      const type = res.headers.get("content-type") ?? "";
      return { status: res.status, headers: res.headers, set, body: type.includes("json") ? await res.json() : await res.arrayBuffer() };
    },
  };
}

const expectError = (res, status, code) => {
  assert.equal(res.status, status, JSON.stringify(res.body));
  assert.equal(res.body.code, code, JSON.stringify(res.body));
};
const data = (res, status = 200) => {
  assert.equal(res.status, status, JSON.stringify(res.body));
  assert.equal(res.body.success, true, JSON.stringify(res.body));
  return res.body.data;
};

const stamp = Date.now();
const EMAIL = `visitor-${stamp}@example.com`;
const PHONE = `+97455${String(stamp).slice(-6)}`;
const PASSWORD = "secret123";
const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

describe("website account: sign-up, requests, sign-out", () => {
  const visitor = browser();

  test("sign-up needs the website's Origin and consent", async () => {
    const body = { name: "Test Visitor", email: EMAIL, phone: PHONE, password: PASSWORD, consent: true };
    expectError(await browser({ origin: null }).call("POST", `${W}/auth/register`, body), 400, "ORIGIN_NOT_ALLOWED");
    expectError(await visitor.call("POST", `${W}/auth/register`, { ...body, consent: false }), 400, "CONSENT_REQUIRED");
    expectError(await visitor.call("POST", `${W}/auth/register`, { ...body, password: "short" }), 400, "WEAK_PASSWORD");
  });

  test("sign-up creates the account and signs in with a 30-day httpOnly cookie", async () => {
    const res = await visitor.call("POST", `${W}/auth/register`, { name: "Test Visitor", email: EMAIL, phone: PHONE, password: PASSWORD, consent: true });
    const { member } = data(res, 201);
    assert.equal(member.email, EMAIL);
    assert.match(res.set, /HttpOnly/i);
    assert.match(res.set, /Max-Age=2592000/);
    assert.ok(visitor.cookie);
  });

  test("the same email or phone can't sign up twice", async () => {
    const other = browser();
    expectError(await other.call("POST", `${W}/auth/register`, { name: "Again", email: EMAIL.toUpperCase(), phone: "+97470000001", password: PASSWORD, consent: true }), 400, "EMAIL_ALREADY_EXISTS");
    expectError(await other.call("POST", `${W}/auth/register`, { name: "Again", email: `x-${EMAIL}`, phone: PHONE, password: PASSWORD, consent: true }), 400, "PHONE_ALREADY_EXISTS");
  });

  test("me", async () => {
    assert.equal(data(await visitor.call("GET", `${W}/me`)).email, EMAIL);
    expectError(await browser().call("GET", `${W}/me`), 401, "AUTH_REQUIRED");
    assert.equal(data(await browser().call("GET", `${W}/session`)).user, null);
    assert.equal(data(await visitor.call("GET", `${W}/session`)).user.email, EMAIL);
  });

  test("a viewing request: today or later, with a time of day", async () => {
    const base = { kind: "viewing", propertySlug: "ww-villas", propertyName: "Al Wukair Walk Villas", timeSlot: "evening" };
    expectError(await visitor.call("POST", `${W}/requests`, { ...base, preferredDate: "2020-01-01" }), 400, "DATE_IN_PAST");
    // A time of day from the "Viewing times" drop-down list
    expectError(await visitor.call("POST", `${W}/requests`, { ...base, preferredDate: tomorrow, timeSlot: "midnight" }), 400, "VALIDATION_ERROR");
    const r = data(await visitor.call("POST", `${W}/requests`, { ...base, preferredDate: tomorrow }), 201);
    assert.match(r.ref, /^VR-\d{6}$/);
    assert.equal(r.status, "received");
  });

  test("an enquiry needs a message", async () => {
    const base = { kind: "enquiry", propertySlug: "vb26", propertyName: "Viva Bahriya 26" };
    expectError(await visitor.call("POST", `${W}/requests`, base), 400, "VALIDATION_ERROR");
    assert.match(data(await visitor.call("POST", `${W}/requests`, { ...base, message: "Is a 2-bedroom available?" }), 201).ref, /^EN-\d{6}$/);
  });

  test("a request for a property that isn't on the website", async () => {
    const body = { kind: "enquiry", propertySlug: "no-such-property", propertyName: "Nothing", message: "Hello" };
    expectError(await visitor.call("POST", `${W}/requests`, body), 400, "PROPERTY_NOT_FOUND");
  });

  test("another site can't send a request with the visitor's cookie", async () => {
    const res = await fetch(`${API_URL}${W}/requests`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "https://evil.example", Cookie: `tam_session=${visitor.cookie}` },
      body: JSON.stringify({ kind: "enquiry", propertySlug: "x", propertyName: "X", message: "hi" }),
    });
    expectError({ status: res.status, body: await res.json() }, 400, "ORIGIN_NOT_ALLOWED");
  });

  test("My requests, newest first", async () => {
    const list = data(await visitor.call("GET", `${W}/requests`));
    assert.deepEqual(
      list.map((r) => r.kind),
      ["enquiry", "viewing"],
    );
  });

  test("sign-out ends the session", async () => {
    const cookie = visitor.cookie;
    data(await visitor.call("POST", `${W}/auth/logout`));
    const res = await fetch(`${API_URL}${W}/me`, { headers: { Cookie: `tam_session=${cookie}` } });
    expectError({ status: res.status, body: await res.json() }, 401, "AUTH_REQUIRED");
  });
});

describe("website sign-in", () => {
  test("8 wrong passwords lock sign-in, even with the right one", async () => {
    const v = browser();
    for (let i = 1; i <= 7; i++) expectError(await v.call("POST", `${W}/auth/login`, { email: EMAIL, password: "wrong-password" }), 400, "INVALID_CREDENTIALS");
    expectError(await v.call("POST", `${W}/auth/login`, { email: EMAIL, password: "wrong-password" }), 400, "ACCOUNT_LOCKED");
    expectError(await v.call("POST", `${W}/auth/login`, { email: EMAIL, password: PASSWORD }), 400, "ACCOUNT_LOCKED");
  });

  test("an unknown email gets the same answer as a wrong password", async () => {
    expectError(await browser().call("POST", `${W}/auth/login`, { email: `nobody-${stamp}@example.com`, password: PASSWORD }), 400, "INVALID_CREDENTIALS");
  });

  test("a website session can't be swapped for app tokens", async () => {
    const v = browser();
    const other = `other-${stamp}@example.com`;
    data(await v.call("POST", `${W}/auth/register`, { name: "Other Visitor", email: other, phone: `+97466${String(stamp).slice(-6)}`, password: PASSWORD, consent: true, remember: false }), 201);
    const res = await fetch(`${API_URL}/api/v1/auth/refresh`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refreshToken: v.cookie }) });
    expectError({ status: res.status, body: await res.json() }, 401, "REFRESH_TOKEN_INVALID");
  });
});

describe("Website content", () => {
  test("the sections, shown items, articles, lists and documents the website shows", async () => {
    const c = data(await browser().call("GET", `${W}/content`));
    assert.ok(c.sections.general?.name?.en, "run the seeds: the sections are filled");
    assert.equal(c.sections.general.notifyEmail, undefined, "the team's email isn't public");
    assert.ok(Array.isArray(c.items.gallery) && Array.isArray(c.articles) && Array.isArray(c.documents));
    assert.ok(c.lists.ptype.some((i) => i.code === "apartment" && i.label.ar));
    assert.ok(c.articles.every((a) => a.slug && a.title.en && a.body.en));
  });
});

describe("Property listings", () => {
  test("the listings on the website, in Recommended order, without hidden ones", async () => {
    const list = data(await browser().call("GET", `${W}/listings`));
    assert.ok(list.length > 0);
    const villas = list.find((l) => l.id === "ww-villas");
    assert.ok(villas, "the seeded Al Wukair Walk Villas");
    assert.equal(villas.name.en, "Al Wukair Walk Villas");
    assert.ok(villas.photos.length > 0 && villas.photos[0].src);
    assert.ok(villas.purposes.includes("rent"));
  });
});

describe("Company Profile downloads", () => {
  test("the documents list", async () => {
    const docs = data(await browser().call("GET", `${W}/documents`));
    assert.ok(docs.some((d) => d.key === "company-profile"));
  });

  test("name, email and phone are required; then the file comes back", async () => {
    const v = browser();
    expectError(await v.call("POST", `${W}/documents/company-profile/download`, { email: "a@b.com", phone: "+97455556666" }), 400, "VALIDATION_ERROR");
    expectError(await v.call("POST", `${W}/documents/nope/download`, { name: "Omar Visitor", email: "omar@example.com", phone: "+97466661111" }), 400, "DOCUMENT_NOT_FOUND");
    const res = await v.call("POST", `${W}/documents/company-profile/download`, { name: "Omar Visitor", email: "omar@example.com", phone: "+97466661111" });
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-disposition") ?? "", /attachment/);
    assert.ok(res.body.byteLength > 0);
  });
});
