import { pageMetadata } from "@/lib/seo";
import { texts } from "@/lib/text";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const { X } = texts(locale);
  return pageMetadata(locale, "/properties/sale", { title: X("h.buy"), description: X("l.buy"), image: "/img/crystal.webp" });
}

// The view itself is in the layout (shared by all, rent and sale)
export default function Page() {
  return null;
}
