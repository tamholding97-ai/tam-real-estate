import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  return {
    locale,
    // The site's texts are in src/content/text.js (from the 16th draft); next-intl only routes the languages
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
