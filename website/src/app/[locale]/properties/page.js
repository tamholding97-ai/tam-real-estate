import { pageMetadata } from "@/lib/seo";
import { getTexts } from "@/lib/content";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const { X } = await getTexts(locale);
  return pageMetadata(locale, "/properties", { title: X("h.all"), description: X("l.all"), image: "/img/promenade.webp" });
}

// The view itself is in the layout (shared by all, rent and sale)
export default function Page() {
  return null;
}
