import { getTranslations, setRequestLocale } from "next-intl/server";
import { MyAccountView } from "@/features/account/components/my-account-view";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "me" });
  return { title: t("title") };
}

export default async function Page({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <MyAccountView />;
}
