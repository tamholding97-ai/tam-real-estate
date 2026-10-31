// The website's parts and contact details (the project generator sets these from project.yaml).
// Page texts are in messages/en.json and ar.json; this file holds what isn't translated.

/** Pages besides Home. Off: not in the menu, the footer or the sitemap, and its address shows "not found". */
export const PAGES = {
  about: true,
  services: true,
  faq: false,
  contact: true,
  privacy: true,
  terms: true,
};

/** Parts that can be switched off */
export const FEATURES = {
  contactForm: true,
  whatsapp: true,
  map: true,
  socialLinks: true,
};

/** How people reach the business. Empty values are simply not shown. */
export const CONTACT = {
  email: "info@tam.com.qa",
  phone: "+974 3133 3472",
  whatsapp: "97431333472",
  mapQuery: "Lusail, Qatar",
};

/** Social media pages (empty: not shown) */
export const SOCIAL = {
  instagram: "",
  x: "",
  facebook: "",
  linkedin: "",
  tiktok: "",
  youtube: "",
};

/** The logo badge in the header: initials, or an image in public/ (e.g. "/logo.svg") */
export const BRAND_INITIALS = "TR";
export const BRAND_LOGO = "/logo.png";

export const pageOn = (key) => key === "home" || Boolean(PAGES[key]);

/** The company name in the footer's copyright line */
export const COMPANY = "TAM Real Estate W.L.L.";
/** "Last updated" on the Privacy policy and Terms of use pages (YYYY-MM-DD) */
export const LEGAL_UPDATED = "2026-10-31";
