import { waLink } from "@/lib/site-content";
import { propertyHref } from "@/lib/paths";
import { modeOf } from "@/lib/properties";
import { texts } from "@/lib/text";
import { Ic } from "./icons";

// A property's card in the list and under "More properties" (the draft's cardHTML).

export const fullName = (t, l) => t.L(l.name) + (l.sub ? ` – ${t.L(l.sub)}` : "");
export const listingWaUrl = (t, l) => waLink(t.site, t.X("waMsg", { p: `${fullName(t, l)}, ${t.L(l.area)}` }));

export function Badges({ t, l }) {
  return (
    <>
      {l.purposes.map((pu) => (
        <span key={pu} className="pb">
          {t.X(pu)}
        </span>
      ))}
      {l.excl && <span className="pb pb--excl">{t.X("excl")}</span>}
    </>
  );
}

function PriceRow({ t, l, pur, sub }) {
  const v = l.price?.[pur];
  if (!v)
    return (
      <div className="pprice__row">
        <span className="pprice__amt">{t.T("pc.price")}</span>
      </div>
    );
  return (
    <div className={`pprice__row${sub ? " pprice__row--sub" : ""}`}>
      <span className="pprice__from">{sub ? t.X(pur === "rent" ? "rentFrom" : "buyFrom") : t.X("from")}</span>
      <span className="pprice__amt">{sub && pur === "buy" ? t.moneyShort(v) : t.money(v)}</span>
      {pur === "rent" && <span className="pprice__per">{t.X("perMonth")}</span>}
    </div>
  );
}

function Specs({ t, l }) {
  return (
    <>
      {l.beds && (
        <li>
          <Ic id="i-bed" />
          {t.X("bedsCard", { n: l.beds[0] === l.beds[1] ? l.beds[0] : `${l.beds[0]}–${l.beds[1]}` })}
        </li>
      )}
      {l.unitLabel && (
        <li>
          <Ic id="i-bldg" />
          {t.L(l.unitLabel)}
        </li>
      )}
      {l.size && (
        <li>
          <Ic id="i-ruler" />
          {t.L(l.size)}
        </li>
      )}
    </>
  );
}

/** mode: the listing type being browsed (all / rent / buy); `t`: the texts with the dashboard's content (the caller's) */
export function PropertyCard({ locale, l, i, mode = "all", t: given }) {
  const t = given ?? texts(locale);
  const name = t.L(l.name);
  const main = modeOf(l, mode);
  const link = propertyHref(locale, l.id);
  return (
    <article className="pcard" style={{ "--i": i }}>
      <a className="pcard__media" href={link} tabIndex={-1} aria-hidden="true">
        {l.photos[0] && <img src={l.photos[0].thumb} alt="" decoding="async" loading="lazy" />}
        <span className="pcard__badges">
          <Badges t={t} l={l} />
        </span>
        <span className="pcard__pics">
          <Ic id="i-cam" />
          {l.photos.length}
        </span>
      </a>
      <div className="pcard__body">
        <div className="pprice">
          <PriceRow t={t} l={l} pur={main} />
          {mode === "all" && l.purposes.filter((pu) => pu !== main).map((pu) => <PriceRow key={pu} t={t} l={l} pur={pu} sub />)}
        </div>
        <h3 className="pcard__title">
          <a href={link}>{name}</a>
          {l.sub && <small>{t.L(l.sub)}</small>}
        </h3>
        <p className="pcard__type">{l.types.map(t.typeName).join(" · ")}</p>
        <p className="pcard__loc">
          <Ic id="i-pin" />
          {t.L(l.area)}
        </p>
        <p className="pcard__ex">{t.L(l.desc)}</p>
        <ul className="pcard__specs">
          <Specs t={t} l={l} />
        </ul>
        <div className="pcard__acts">
          <a className="btn btn--solid btn--sm" href={link}>
            <span>{t.X("view")}</span>
          </a>
          <a className="wa-btn" href={listingWaUrl(t, l)} target="_blank" rel="noopener" aria-label={`${t.T("pp.wa")}: ${name}`}>
            <svg aria-hidden="true">
              <use href="#b-wa" />
            </svg>
          </a>
        </div>
      </div>
    </article>
  );
}
