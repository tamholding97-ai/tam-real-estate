import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ComingSoon } from "@/components/layout/coming-soon";
import { SOON_KEYS } from "@/components/layout/nav-items";
import { RequirePermission } from "@/features/auth/components/require-permission";

// The menu's pages that aren't built yet (nav-items.js `soon`): one placeholder each, replaced by the
// real page's own folder when it is built
export function generateStaticParams() {
  return Object.keys(SOON_KEYS).map((soon) => ({ soon }));
}

export async function generateMetadata({ params }) {
  const { locale, soon } = await params;
  if (!SOON_KEYS[soon]) return {};
  const t = await getTranslations({ locale, namespace: "nav.items" });
  return { title: t(SOON_KEYS[soon].key) };
}

export default async function Page({ params }) {
  const { locale, soon } = await params;
  const route = SOON_KEYS[soon];
  if (!route) notFound();
  setRequestLocale(locale);
  return (
    <RequirePermission permission={route.permission}>
      <ComingSoon navKey={route.key} />
    </RequirePermission>
  );
}
