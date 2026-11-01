import { notFound } from "next/navigation";
import { IBM_Plex_Sans_Arabic, Jost, Marcellus, Reem_Kufi } from "next/font/google";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { Providers } from "@/components/providers";
import { THEME_SCRIPT } from "@/components/layout/theme-toggle";
import { getDirection, routing } from "@/i18n/routing";
import "@/styles/globals.css";

// The prototype's fonts: Jost (text) and Marcellus (headings) in English, IBM Plex Sans Arabic (text)
// and Reem Kufi (headings) in Arabic
const jost = Jost({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-jost", display: "swap" });
const marcellus = Marcellus({ subsets: ["latin"], weight: "400", variable: "--font-marcellus", display: "swap" });
const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-arabic",
  display: "swap",
});
const reemKufi = Reem_Kufi({ subsets: ["arabic"], weight: ["500", "600", "700"], variable: "--font-reem-kufi", display: "swap" });

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    title: { default: t("title"), template: `%s · ${t("title")}` },
    description: t("description"),
  };
}

export default async function LocaleLayout({ children, params }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const messages = await getMessages();
  const dir = getDirection(locale);

  return (
    <html lang={locale} dir={dir} className={`${jost.variable} ${marcellus.variable} ${plexArabic.variable} ${reemKufi.variable}`} suppressHydrationWarning>
      <head>
        {/* The saved theme before the first paint (no flash of the wrong colours) */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <Providers dir={dir}>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
