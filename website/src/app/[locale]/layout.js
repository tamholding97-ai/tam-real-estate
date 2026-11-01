import { notFound } from "next/navigation";
import Script from "next/script";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { AuthProvider } from "@/components/site/auth";
import { Backdrop, Footer, Loader } from "@/components/site/chrome";
import { SiteEffects } from "@/components/site/effects";
import { Header } from "@/components/site/header";
import { Sprite } from "@/components/site/icons";
import { LightboxProvider } from "@/components/site/lightbox";
import { ListingsProvider } from "@/components/site/listings";
import { getDirection, routing } from "@/i18n/routing";
import { getListings } from "@/lib/listings";
import { SITE_URL } from "@/lib/seo";
import { texts } from "@/lib/text";
import "@/styles/globals.css";

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
const FONTS =
  "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600&family=Jost:wght@300;400;500;600&family=Marcellus&family=Reem+Kufi:wght@500;600;700&display=swap";

// Before the page shows: scripts are on (the draft's html.js), and the menu bar's style for this
// page (html[data-view]), so nothing jumps
const BOOT = `(function(){var d=document.documentElement,p=location.pathname.replace(/^\\/(en|ar)(?=\\/|$)/,'')||'/';d.classList.add('js');d.setAttribute('data-view',p==='/'?'home':/^\\/properties(\\/|$)/.test(p)?'properties':p==='/account'?'account':'page');})();`;

// Every page is built ahead of time in each language, and rebuilt when the properties change (lib/listings)
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const { T } = texts(locale);
  const name = T("ld.name");
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: name, template: `%s · ${name}` },
    description:
      locale === "ar"
        ? "تم العقارية: الاستثمار العقاري والوساطة وإدارة الأملاك والاستشارات في لوسيل، قطر. الشريك الحصري للوكير ووك."
        : "TAM Real Estate: real estate investment, brokerage, property management and consulting in Lusail, Qatar. Exclusive partner of Al Wukair Walk.",
    icons: { icon: "/img/favicon.png" },
  };
}

export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function LocaleLayout({ children, params }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const { T, A } = texts(locale);
  const listings = await getListings();

  return (
    <html lang={locale} dir={getDirection(locale)} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={FONTS} />
      </head>
      <body>
        <Sprite />
        <a className="skip" href="#main">
          {T("skip")}
        </a>
        <Backdrop />
        <Loader locale={locale} />
        <ListingsProvider listings={listings}>
          <AuthProvider locale={locale}>
            <LightboxProvider labels={{ gallery: A("aria.gallery"), close: A("aria.close"), prev: A("aria.prev"), next: A("aria.next") }}>
              <Header locale={locale} />
              <div className="site" id="main">
                {children}
                <Footer locale={locale} />
              </div>
            </LightboxProvider>
          </AuthProvider>
        </ListingsProvider>
        <SiteEffects />
        {GA_ID && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
            <Script id="ga" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA_ID}');`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
