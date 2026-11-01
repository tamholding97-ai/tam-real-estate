import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import { Properties, PropertiesView } from "@/components/site/properties";

// All, for rent and for sale share one view, so switching tabs keeps the filters and fades the banner
export default async function PropertiesLayout({ children, params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <Suspense fallback={<PropertiesView locale={locale} />}>
        <Properties locale={locale} />
      </Suspense>
      {children}
    </>
  );
}
