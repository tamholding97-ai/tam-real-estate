import { notFound } from "next/navigation";

// Any address the website doesn't have shows its own 404 page (not-found.js, with the header and footer),
// not Next.js's plain one.
export default function UnknownPage() {
  notFound();
}
