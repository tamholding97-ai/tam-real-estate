"use client";

import { useLocale, useTranslations } from "next-intl";
import { FileText, Play } from "lucide-react";
import { cn } from "@/lib/cn";

export const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif";

/** A photo's description, a video's title or a document's name, in the dashboard's language */
export function useMediaName() {
  const locale = useLocale();
  const t = useTranslations("siteContent");
  return (m) =>
    m
      ? (locale === "ar" ? m.altAr || m.altEn : m.altEn || m.altAr) || m.fileName || t("mg.noName")
      : "";
}

/** "YouTube" / "Vimeo" from a video link */
export function videoHost(url, t) {
  if (/youtu\.?be/.test(url ?? "")) return t("net.youtube");
  if (/vimeo\.com/.test(url ?? "")) return t("net.vimeo");
  return t("mg.type.video");
}

// The page each website section or list section is edited on
const SECTION_PAGE = {
  general: ["generalSettings", "/general-settings"],
  about: ["aboutGroup", "/about-group"],
  contact: ["contactHours", "/contact-hours"],
  links: ["linkControl", "/link-control"],
  "companies-head": ["groupCompanies", "/group-companies"],
  "fields-head": ["fieldsOfWork", "/fields-of-work"],
  "partners-head": ["partners", "/partners"],
  "gallery-head": ["photosVideos", "/photos-videos"],
  "documents-head": ["companyProfiles", "/company-profiles"],
};
const ITEM_PAGE = {
  companies: ["groupCompanies", "/group-companies"],
  fields: ["fieldsOfWork", "/fields-of-work"],
  partners: ["partners", "/partners"],
  gallery: ["photosVideos", "/photos-videos"],
};

/** One place a photo or video is used -> { name, page, href } */
export function useUseLink() {
  const locale = useLocale();
  const t = useTranslations("siteContent");
  const tn = useTranslations("nav.items");
  const L = (n) => (locale === "ar" ? n?.ar || n?.en : n?.en || n?.ar) ?? "";
  return (u) => {
    switch (u.area) {
      case "listing":
        return { name: L(u.name), page: tn("listings"), href: `/website/listings/${u.id}` };
      case "article":
        return { name: L(u.name), page: tn("articles"), href: `/articles/${u.id}` };
      case "document":
        return { name: L(u.name), page: tn("companyProfiles"), href: "/company-profiles" };
      case "project":
        return { name: L(u.name), page: tn("properties"), href: "/properties" };
      case "section": {
        const [key, href] = SECTION_PAGE[u.key] ?? ["savedGallery", "/saved-gallery"];
        return { name: tn(key), page: t("mg.sectionText"), href };
      }
      case "item": {
        const [key, href] = ITEM_PAGE[u.section] ?? ["savedGallery", "/saved-gallery"];
        return { name: L(u.name), page: tn(key), href };
      }
      case "video":
        return {
          name: t("mg.posterOf", { name: L(u.name) }),
          page: tn("savedGallery"),
          href: `/saved-gallery?open=${u.id}`,
        };
      default:
        return { name: "", page: "", href: "/saved-gallery" };
    }
  };
}

/** A photo (a logo shown whole on its light or dark background), a video's cover with a play mark, or a document */
export function MediaVisual({ m, large = false, className }) {
  const src = large ? m.preview : m.previewThumb;
  if (m.type === "file")
    return (
      <span className={cn("bg-surface-3 text-muted grid size-full place-items-center", className)}>
        <span className="grid justify-items-center gap-1">
          <FileText className={large ? "size-12" : "size-9"} aria-hidden />
          <b className="text-ink-2 text-[0.8rem] tracking-wide">{m.fileType}</b>
        </span>
      </span>
    );
  return (
    <span
      className={cn(
        "relative block size-full overflow-hidden",
        m.logo === "dark" ? "bg-[#0b3a55]" : m.logo ? "bg-white" : "bg-surface-3",
        className,
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- a website photo or an uploaded picture
        <img
          src={src}
          alt=""
          loading="lazy"
          className={cn("size-full", m.logo ? "object-contain p-[12%]" : "object-cover")}
        />
      ) : (
        <span className="text-muted grid size-full place-items-center">
          <Play className="size-8" aria-hidden />
        </span>
      )}
      {m.type === "video" && src && (
        <span className="absolute inset-0 grid place-items-center">
          <span className="grid size-12 place-items-center rounded-full bg-black/55 text-white">
            <Play className="size-5 translate-x-px" aria-hidden />
          </span>
        </span>
      )}
    </span>
  );
}
