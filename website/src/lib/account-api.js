// The website's calls to its accounts API (the mobile API, at /api/v1/website on this same address:
// nginx on the server, a rewrite in development). Sign-in is an httpOnly cookie the browser sends by
// itself; nothing is kept in localStorage. Use from client components.
//
// Every call resolves to { ok: true, data } or { ok: false, code, message } (message is in the
// visitor's language). Branch on `code`, e.g. ACCOUNT_LOCKED, EMAIL_ALREADY_EXISTS, DATE_IN_PAST,
// AUTH_REQUIRED (not signed in: send them to Create account with ?next=<this page>).

const BASE = "/api/v1/website";

async function call(method, path, { body, locale = "en" } = {}) {
  try {
    const res = await fetch(`${BASE}${path}`, {
      method,
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", "Accept-Language": locale },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = await res.json();
    return json.success ? { ok: true, data: json.data } : { ok: false, code: json.code, message: json.message };
  } catch {
    return { ok: false, code: "NETWORK_ERROR", message: locale === "ar" ? "تعذّر الاتصال. حاول مجددًا." : "Couldn't connect. Please try again." };
  }
}

export const accountApi = {
  /** { name, email, phone, password, consent: true, remember? } -> { member } (signed in) */
  register: (payload, locale) => call("POST", "/auth/register", { body: payload, locale }),
  /** { email, password, remember? } -> { member } */
  login: (payload, locale) => call("POST", "/auth/login", { body: payload, locale }),
  logout: (locale) => call("POST", "/auth/logout", { locale }),
  /** The signed-in visitor, or { ok: false, code: "AUTH_REQUIRED" } */
  me: (locale) => call("GET", "/me", { locale }),
  /** Who is signed in: { user } or { user: null } (no 401 for a guest) */
  session: (locale) => call("GET", "/session", { locale }),
  /** My requests, newest first */
  myRequests: (locale) => call("GET", "/requests", { locale }),
  /** { propertySlug, preferredDate: "YYYY-MM-DD", timeSlot: morning | afternoon | evening, message? } */
  requestViewing: (payload, locale) => call("POST", "/requests", { body: { kind: "viewing", ...payload }, locale }),
  /** { propertySlug, message } */
  sendEnquiry: (payload, locale) => call("POST", "/requests", { body: { kind: "enquiry", ...payload }, locale }),
  /** The Company Profile page's documents: [{ key, title }] */
  documents: (locale) => call("GET", "/documents", { locale }),
};

/**
 * Company Profile download: { name, email, phone } -> saves the browser a file, or { ok: false, … }.
 * The documents folder is private; this form is the only way to the files.
 */
export async function downloadDocument(key, payload, locale = "en") {
  try {
    const res = await fetch(`${BASE}/documents/${encodeURIComponent(key)}/download`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", "Accept-Language": locale },
      body: JSON.stringify(payload),
    });
    if ((res.headers.get("content-type") ?? "").includes("application/json")) {
      const json = await res.json();
      return { ok: false, code: json.code, message: json.message };
    }
    const name = res.headers.get("content-disposition")?.match(/filename="([^"]+)"/)?.[1] ?? `${key}.pdf`;
    const url = URL.createObjectURL(await res.blob());
    const a = Object.assign(document.createElement("a"), { href: url, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return { ok: true };
  } catch {
    return { ok: false, code: "NETWORK_ERROR", message: locale === "ar" ? "تعذّر الاتصال. حاول مجددًا." : "Couldn't connect. Please try again." };
  }
}
