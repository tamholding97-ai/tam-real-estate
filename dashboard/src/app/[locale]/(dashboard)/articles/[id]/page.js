import { getTranslations, setRequestLocale } from "next-intl/server";
import { RequirePermission } from "@/features/auth/components/require-permission";
import { ArticleEditView } from "@/features/blog/components/article-edit-view";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "nav.items" });
  return { title: t("articles") };
}

/** /articles/new: a new article; /articles/<id>: edit one */
export default async function Page({ params }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return (
    <RequirePermission permission="website.content">
      <ArticleEditView id={id === "new" ? null : id} />
    </RequirePermission>
  );
}
