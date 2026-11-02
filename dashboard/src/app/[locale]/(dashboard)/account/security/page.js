import { getTranslations, setRequestLocale } from "next-intl/server";
import { SecurityView } from "@/features/account/components/security-view";
import { redirect } from "@/i18n/navigation";
import { FEATURES } from "@/lib/features";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: t("title") };
}

export default async function Page({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  // Two-step verification is off for this dashboard: My account instead
  if (!FEATURES.adminTwoFactor) redirect({ href: "/account", locale });
  return <SecurityView />;
}
