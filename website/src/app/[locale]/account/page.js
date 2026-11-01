import { setRequestLocale } from "next-intl/server";
import { Account } from "@/components/site/account";
import { pageMetadata } from "@/lib/seo";
import { texts } from "@/lib/text";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const { T } = texts(locale);
  return { ...pageMetadata(locale, "/account", { title: T("ac.signin"), description: T("ac.inSub") }), robots: { index: false } };
}

export default async function AccountPage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <Account locale={locale} />;
}
