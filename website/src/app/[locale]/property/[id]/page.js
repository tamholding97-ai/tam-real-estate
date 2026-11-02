import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Ic } from "@/components/site/icons";
import { Badges, PropertyCard } from "@/components/site/property-card";
import { PropertyGallery, RequestCard } from "@/components/site/property-page";
import { AMEN_IC, FEAT_IC } from "@/content/site";
import { routing } from "@/i18n/routing";
import { getListing, getListings } from "@/lib/listings";
import { href } from "@/lib/paths";
import { pageMetadata } from "@/lib/seo";
import { getTexts } from "@/lib/content";

// Built ahead of time; a property added later is built on its first visit
export async function generateStaticParams() {
  const listings = await getListings();
  return routing.locales.flatMap((locale) => listings.map((l) => ({ locale, id: l.id })));
}

export async function generateMetadata({ params }) {
  const { locale, id } = await params;
  const l = await getListing(id);
  if (!l) return {};
  const { L } = await getTexts(locale);
  return pageMetadata(locale, `/property/${id}`, { title: L(l.name) + (l.sub ? ` – ${L(l.sub)}` : ""), description: L(l.desc), image: l.photos[0]?.src });
}

export default async function PropertyPage({ params }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const listings = await getListings();
  const l = listings.find((x) => x.id === id);
  if (!l) notFound();
  const t = await getTexts(locale);
  const { T, X, L } = t;
  const name = L(l.name);
  const main = l.purposes[0];
  const facts = [
    ["i-bldg", X("f.type"), l.types.map(t.typeName).join(" · ")],
    ["i-key", X("f.purpose"), l.purposes.map((x) => X(x)).join(" · ")],
    ...(l.beds ? [["i-bed", X("f.beds"), l.beds[0] === l.beds[1] ? String(l.beds[0]) : `${l.beds[0]}–${l.beds[1]}`]] : []),
    ...(l.unitLabel ? [["i-grid", X("f.units"), L(l.unitLabel)]] : []),
    ...(l.size ? [["i-ruler", X("f.size"), L(l.size)]] : []),
  ];
  const similar = listings.filter((x) => x.id !== l.id)
    .sort((a, b) => b.purposes.includes(main) - a.purposes.includes(main))
    .slice(0, 3);

  return (
    <div className="view" id="view-property">
      <section className="phead prop-page" aria-labelledby="ppTitle">
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <a href={href(locale, "home")}>{T("nav.home")}</a>
            <span aria-hidden="true">/</span>
            <a href={href(locale, "properties")}>{T("nav.properties")}</a>
            <span aria-hidden="true">/</span>
            <span>{name}</span>
          </nav>
          <div className="pp-head">
            <div className="pp-head__main">
              <p className="pcard__type">{l.types.map(t.typeName).join(" · ")}</p>
              <h1 className="pp-title" id="ppTitle">
                {name}
                {l.sub && <small>{L(l.sub)}</small>}
              </h1>
              <div className="pp-locrow">
                <p className="pcard__loc pp-loc">
                  <Ic id="i-pin" />
                  <span>{L(l.area)}</span>
                </p>
                <a
                  className="pp-dir"
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${l.name.en} ${l.area.en} Qatar`)}`}
                  target="_blank"
                  rel="noopener"
                >
                  <Ic id="i-pin" />
                  <span>{T("pp.directions")}</span>
                  <Ic id="i-ext" className="ic ic-dir" />
                </a>
              </div>
            </div>
            <div className="pp-head__side">
              <span className="pp-badges">
                <Badges t={t} l={l} />
              </span>
              <div className="pp-prices">
                {l.purposes.map((pu, i) => {
                  const v = l.price?.[pu];
                  return (
                    <div key={pu} className={`pp-pr${i ? " pp-pr--sub" : ""}`}>
                      <small>
                        <Ic id={pu === "rent" ? "i-key" : "i-home"} />
                        {X(pu === "rent" ? "rentFrom" : "buyFrom")}
                      </small>
                      <strong>
                        {v ? t.money(v) : T("pc.price")}
                        {v && pu === "rent" && (
                          <>
                            {" "}
                            <span>{X("perMonth")}</span>
                          </>
                        )}
                      </strong>
                      {pu === "rent" && l.priceNote && <em>{L(l.priceNote)}</em>}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <PropertyGallery locale={locale} id={l.id} />
          <ul className="pp-facts">
            {facts.map(([ic, k, v]) => (
              <li key={k}>
                <Ic id={ic} />
                <span>
                  <small>{k}</small>
                  <strong>{v}</strong>
                </span>
              </li>
            ))}
          </ul>
          <div className="pp-grid">
            <div className="pp-main">
              <section className="pp-sec">
                <h2>{T("pp.overview")}</h2>
                <p className="pp-desc">{L(l.desc)}</p>
              </section>
              <section className="pp-sec">
                <h2>{T("pd.features")}</h2>
                <ul className="pp-feats">
                  {(l.feats || []).map((f, i) => (
                    <li key={i} className="pp-feat">
                      <span className="pp-feat__ic">
                        <Ic id={FEAT_IC[f.i] || "i-check"} />
                      </span>
                      <span>{L(f)}</span>
                    </li>
                  ))}
                </ul>
              </section>
              {l.amen.length > 0 && (
                <section className="pp-sec">
                  <h2>{T("pf.amen")}</h2>
                  <ul className="pp-amen">
                    {l.amen.map((a) => (
                      <li key={a}>
                        <Ic id={AMEN_IC[a] || "i-check"} />
                        {X(`amen.${a}`)}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
            <RequestCard locale={locale} id={l.id} />
          </div>
          <section className="pp-similar">
            <h2>{T("pp.similar")}</h2>
            <div className="pgrid">
              {similar.map((x, i) => (
                <PropertyCard key={x.id} locale={locale} l={x} i={i} t={t} />
              ))}
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}
