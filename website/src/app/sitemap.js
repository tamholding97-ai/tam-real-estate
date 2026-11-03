import { routing } from "@/i18n/routing";
import { getTexts } from "@/lib/content";
import { getListings } from "@/lib/listings";
import { urlOf } from "@/lib/seo";

// /sitemap.xml: every public page in each language (with its other-language address)
const PAGES = [
  ["/", 1],
  ["/project", 0.8],
  ["/properties", 0.9],
  ["/properties/rent", 0.8],
  ["/properties/sale", 0.8],
  ["/links", 0.4],
  ["/blog", 0.6],
  ["/company-profile", 0.6],
];

export default async function sitemap() {
  const listings = (await getListings()).map((l) => [`/property/${l.id}`, 0.8]);
  // The articles and documents shown now (edited in the dashboard)
  const { posts, docs } = await getTexts("en");
  const more = [...posts.map((p) => [`/blog/${p.slug}`, 0.5]), ...docs.map((d) => [`/company-profile/${d.key}`, 0.4])];
  return [...PAGES, ...more, ...listings].flatMap(([path, priority]) =>
    routing.locales.map((locale) => ({
      url: urlOf(locale, path),
      changeFrequency: path === "/" ? "weekly" : "monthly",
      priority,
      alternates: { languages: Object.fromEntries(routing.locales.map((l) => [l, urlOf(l, path)])) },
    })),
  );
}
