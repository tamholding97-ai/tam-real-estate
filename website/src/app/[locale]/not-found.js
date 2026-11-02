import { getLocale } from "next-intl/server";
import { Ic } from "@/components/site/icons";
import { href } from "@/lib/paths";
import { getTexts } from "@/lib/content";

export default async function NotFound() {
  const locale = await getLocale();
  const { T } = await getTexts(locale);
  const ar = locale === "ar";
  return (
    <div className="view">
      <section className="phead">
        <div className="wrap">
          <div className="blog-head">
            <div>
              <p className="eyebrow">404</p>
              <h1 className="blog-title">{ar ? "الصفحة غير موجودة" : "Page not found"}</h1>
            </div>
            <p className="blog-lead">{ar ? "ربما نُقلت هذه الصفحة أو لم تعد متاحة." : "This page may have moved or is no longer available."}</p>
          </div>
          <a className="btn btn--solid" href={href(locale, "home")}>
            <span>{T("nav.home")}</span>
            <Ic id="i-arrow" className="ic ic-dir" />
          </a>
        </div>
      </section>
    </div>
  );
}
