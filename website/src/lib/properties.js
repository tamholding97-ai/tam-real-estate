import { TEXT, PX } from "@/content/text";

// The draft's property search: which listings match the filters, and the counts beside each option.

/** The filters (the draft's P), all off */
export const NO_FILTERS = { loc: "all", type: "all", beds: "any", q: "", amen: [], excl: false, pmin: 0, pmax: 0 };

/** The listing's price to show first: the chosen listing type when it has one, else its first */
export const modeOf = (l, mode) => (mode !== "all" && l.purposes.includes(mode) ? mode : l.purposes[0]);

export function matches(l, mode, P) {
  if (mode !== "all" && !l.purposes.includes(mode)) return false;
  if (P.loc !== "all" && l.loc !== P.loc) return false;
  if (P.type !== "all" && !l.types.includes(P.type)) return false;
  if (P.beds !== "any") {
    if (!l.beds) return false;
    const b = +P.beds;
    if (b >= 5) {
      if (l.beds[1] < 5) return false;
    } else if (b < l.beds[0] || b > l.beds[1]) return false;
  }
  if (P.excl && !l.excl) return false;
  if (mode !== "all" && (P.pmin || P.pmax)) {
    const pr = l.price?.[mode];
    if (!pr) return false;
    if (P.pmin && pr < P.pmin) return false;
    if (P.pmax && pr > P.pmax) return false;
  }
  if (P.amen.some((a) => !l.amen.includes(a))) return false;
  if (P.q) {
    // Both languages, so a search in either finds it
    const hay = [l.name.en, l.name.ar, l.sub?.en ?? "", l.sub?.ar ?? "", l.area.en, l.area.ar, PX.en[`loc.${l.loc}`], PX.ar[`loc.${l.loc}`]]
      .concat(l.types.map((t) => `${TEXT.en[`type.${t}`]} ${TEXT.ar[`type.${t}`]}`))
      .join(" ")
      .toLowerCase();
    if (
      P.q
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean)
        .some((w) => !hay.includes(w))
    )
      return false;
  }
  return true;
}

/** How many listings of this type (rent / buy / all) are in a location or of a property type */
export function countFor(listings, mode, kind, v) {
  return listings.filter((l) => {
    if (mode !== "all" && !l.purposes.includes(mode)) return false;
    if (v === "all") return true;
    return kind === "loc" ? l.loc === v : l.types.includes(v);
  }).length;
}

export function sortListings(list, sort, mode, lang) {
  const out = [...list];
  if (sort === "name") out.sort((a, b) => (a.name[lang] || a.name.en).localeCompare(b.name[lang] || b.name.en, lang));
  else if (sort === "units") out.sort((a, b) => (b.units || 0) - (a.units || 0));
  else if (sort === "priceAsc" || sort === "priceDesc") {
    const d = sort === "priceAsc" ? 1 : -1;
    out.sort((a, b) => d * ((a.price?.[mode] || 9e15) - (b.price?.[mode] || 9e15)));
  }
  return out;
}
