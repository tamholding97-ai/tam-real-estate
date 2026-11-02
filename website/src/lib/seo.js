import { routing } from "@/i18n/routing";
import { getTexts } from "./content";

export const SITE_URL = (process.env.SITE_URL || "http://localhost:3011").replace(/\/$/, "");

/** A page's address in a language: urlOf("ar", "/project") → https://tam.com.qa/ar/project */
export const urlOf = (locale, path) => `${SITE_URL}/${locale}${path === "/" ? "" : path}`;

/**
 * A page's title, description, its address in each language (search engines show the right one) and
 * the sharing preview. `path` is the address without the language ("/" for home).
 */
export async function pageMetadata(locale, path, { title, description, image } = {}) {
  const name = (await getTexts(locale)).T("ld.name");
  return {
    title: title ? title : { absolute: name },
    description,
    alternates: {
      canonical: urlOf(locale, path),
      languages: Object.fromEntries(routing.locales.map((l) => [l, urlOf(l, path)])),
    },
    openGraph: {
      type: "website",
      siteName: name,
      title: title ? `${title} · ${name}` : name,
      description,
      url: urlOf(locale, path),
      locale: locale === "ar" ? "ar_QA" : "en_US",
      images: [image ?? "/img/hero.webp"],
    },
  };
}
