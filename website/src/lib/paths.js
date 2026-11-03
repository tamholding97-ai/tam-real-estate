// The website's addresses. The draft was one page with #anchors; here each view has its own address
// in each language (/en/…, /ar/…), and the home page's sections keep their anchors.

const ROUTES = {
  home: ["", ""],
  about: ["", "about"],
  services: ["", "services"],
  contact: ["", "contact"],
  project: ["/project", ""],
  gallery: ["/project", "gallery"],
  blog: ["/blog", ""],
  profile: ["/company-profile", ""],
  properties: ["/properties", ""],
  rent: ["/properties/rent", ""],
  sale: ["/properties/sale", ""],
  account: ["/account", ""],
  links: ["/links", ""],
};

/** The address of a page or home section, e.g. href("ar", "rent") → /ar/properties/rent */
export function href(locale, token, query) {
  const [path, hash] = ROUTES[token] ?? ROUTES.home;
  const qs = query ? new URLSearchParams(Object.entries(query).filter(([, v]) => v != null && v !== "")).toString() : "";
  return `/${locale}${path}${qs ? `?${qs}` : ""}${hash ? `#${hash}` : ""}`;
}

export const propertyHref = (locale, id, query) => {
  const qs = query ? new URLSearchParams(query).toString() : "";
  return `/${locale}/property/${id}${qs ? `?${qs}` : ""}`;
};
export const postHref = (locale, slug) => `/${locale}/blog/${slug}`;
export const docHref = (locale, key) => `/${locale}/company-profile/${key}`;

/** The address without its language: /ar/properties/rent → /properties/rent */
export const stripLocale = (pathname) => pathname.replace(/^\/(en|ar)(?=\/|$)/, "") || "/";

/**
 * How the draft styled the page around it (html[data-view]): the home page and the properties pages
 * have a photo under a see-through menu bar; the account page has its own layout.
 */
export function viewOf(pathname) {
  const p = stripLocale(pathname);
  if (p === "/") return "home";
  if (p === "/properties" || p.startsWith("/properties/")) return "properties";
  if (p === "/account") return "account";
  return "page";
}

/** Which menu item is current (the draft's data-nav) */
export function navOf(pathname) {
  const p = stripLocale(pathname);
  if (p === "/") return "home";
  if (p.startsWith("/project")) return "project";
  if (p.startsWith("/properties") || p.startsWith("/property/")) return "properties";
  if (p.startsWith("/blog")) return "blog";
  if (p.startsWith("/company-profile")) return "profile";
  return "";
}
