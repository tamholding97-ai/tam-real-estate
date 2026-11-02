import { redirect } from "@/i18n/navigation";

// Moved under the Admin team page
export default async function Page({ params }) {
  const { locale } = await params;
  redirect({ href: "/admins/permissions", locale });
}
