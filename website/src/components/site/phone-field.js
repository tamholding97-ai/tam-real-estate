"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
// Flags as small SVGs (emoji flags don't show on Windows); only the countries below are bundled
import {
  QA, SA, AE, KW, BH, OM, AF, AL, DZ, AR, AM, AU, AT, AZ, BD, BY, BE, BA, BR, BG, CA, CL, CN, CO, HR, CY, CZ, DK, DJ, EG, ER, EE, ET, FI, FR, GE, DE, GH, GR, HK, HU, IN, ID, IR, IQ, IE, IT, JP, JO, KZ, KE, KR, KG, LB, LY, LT, LU, MY, MV, MT, MR, MX, MA, NP, NL, NZ, NG, NO, PK, PS, PH, PL, PT, RO, RU, RW, SN, RS, SG, SK, SI, SO, ZA, ES, LK, SD, SE, CH, SY, TW, TJ, TZ, TH, TN, TR, TM, UG, UA, GB, US, UZ, VN, YE,
} from "country-flag-icons/react/3x2";

// Country code + number, as in the dashboard's phone field. The value stays one string
// ("+974 55123344"; "" when no number), which the API normalizes. Qatar is the default.

const DEFAULT_COUNTRY = "QA";
// Shown first, in this order: Qatar, then the rest of the GCC
const TOP = ["QA", "SA", "AE", "KW", "BH", "OM"];

// ISO code -> dial code
const COUNTRIES = {
  QA: "974", SA: "966", AE: "971", KW: "965", BH: "973", OM: "968",
  AF: "93", AL: "355", DZ: "213", AR: "54", AM: "374", AU: "61", AT: "43", AZ: "994",
  BD: "880", BY: "375", BE: "32", BA: "387", BR: "55", BG: "359", CA: "1", CL: "56",
  CN: "86", CO: "57", HR: "385", CY: "357", CZ: "420", DK: "45", DJ: "253", EG: "20",
  ER: "291", EE: "372", ET: "251", FI: "358", FR: "33", GE: "995", DE: "49", GH: "233",
  GR: "30", HK: "852", HU: "36", IN: "91", ID: "62", IR: "98", IQ: "964", IE: "353",
  IT: "39", JP: "81", JO: "962", KZ: "7", KE: "254", KR: "82", KG: "996", LB: "961",
  LY: "218", LT: "370", LU: "352", MY: "60", MV: "960", MT: "356", MR: "222", MX: "52",
  MA: "212", NP: "977", NL: "31", NZ: "64", NG: "234", NO: "47", PK: "92", PS: "970",
  PH: "63", PL: "48", PT: "351", RO: "40", RU: "7", RW: "250", SN: "221", RS: "381",
  SG: "65", SK: "421", SI: "386", SO: "252", ZA: "27", ES: "34", LK: "94", SD: "249",
  SE: "46", CH: "41", SY: "963", TW: "886", TJ: "992", TZ: "255", TH: "66", TN: "216",
  TR: "90", TM: "993", UG: "256", UA: "380", GB: "44", US: "1", UZ: "998", VN: "84", YE: "967",
};
const FLAGS = { QA, SA, AE, KW, BH, OM, AF, AL, DZ, AR, AM, AU, AT, AZ, BD, BY, BE, BA, BR, BG, CA, CL, CN, CO, HR, CY, CZ, DK, DJ, EG, ER, EE, ET, FI, FR, GE, DE, GH, GR, HK, HU, IN, ID, IR, IQ, IE, IT, JP, JO, KZ, KE, KR, KG, LB, LY, LT, LU, MY, MV, MT, MR, MX, MA, NP, NL, NZ, NG, NO, PK, PS, PH, PL, PT, RO, RU, RW, SN, RS, SG, SK, SI, SO, ZA, ES, LK, SD, SE, CH, SY, TW, TJ, TZ, TH, TN, TR, TM, UG, UA, GB, US, UZ, VN, YE };

// When two countries share a code, this one is picked for a typed number
const PREFERRED = { 1: "US", 7: "RU" };

/** "+974 5512 3344" -> { country: "QA", number: "5512 3344" }. Unknown codes keep the whole value. */
function splitPhone(value) {
  const raw = (value ?? "").trim();
  if (!raw.startsWith("+") && !raw.startsWith("00")) return { country: DEFAULT_COUNTRY, number: raw };
  const digits = raw.replace(/^00/, "").replace(/[^\d]/g, "");
  for (const length of [3, 2, 1]) {
    const dial = digits.slice(0, length);
    const matches = Object.keys(COUNTRIES).filter((code) => COUNTRIES[code] === dial);
    if (matches.length) {
      const rest = raw.replace(/^(\+|00)\s*/, "").replace(new RegExp(`^${dial}[\\s-]*`), "");
      return { country: PREFERRED[dial] ?? matches[0], number: rest };
    }
  }
  return { country: DEFAULT_COUNTRY, number: raw };
}

const joinPhone = (country, number) => (number.trim() ? `+${COUNTRIES[country]} ${number.trim()}` : "");

function Flag({ code }) {
  const Svg = FLAGS[code];
  return Svg ? <Svg aria-hidden className="tel__flag" /> : <span aria-hidden className="tel__flag" />;
}

/**
 * The website's phone field: the country code (flag and dial code) and the number. `id` goes on the
 * number box, so the field's <label htmlFor> points at it. `M`: the site's texts (ccLabel, ccSearch, ccNone).
 */
export function PhoneField({ id, value, onChange, lang, M, invalid, placeholder = "5555 1234" }) {
  const [parts, setParts] = useState(() => splitPhone(value));
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const box = useRef(null);
  const search = useRef(null);
  const btn = useRef(null);
  const listId = useId();

  // Follow outside changes (a form cleared after sending)
  useEffect(() => {
    if (joinPhone(parts.country, parts.number) !== (value ?? "")) setParts(splitPhone(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the form value changes
  }, [value]);

  // Country names in the page's language, for the list and the search
  const name = useMemo(() => {
    try {
      const d = new Intl.DisplayNames([lang], { type: "region" });
      return (code) => d.of(code) ?? code;
    } catch {
      return (code) => code;
    }
  }, [lang]);
  const rest = useMemo(() => Object.keys(COUNTRIES).filter((c) => !TOP.includes(c)).sort((a, b) => name(a).localeCompare(name(b), lang)), [name, lang]);

  const q = query.trim().toLowerCase().replace(/^\+/, "");
  const matches = (c) => !q || name(c).toLowerCase().includes(q) || COUNTRIES[c].startsWith(q) || c.toLowerCase() === q;
  const top = TOP.filter(matches);
  const others = rest.filter(matches);

  const update = (next) => {
    setParts(next);
    onChange(joinPhone(next.country, next.number));
  };
  const close = (focus) => {
    setOpen(false);
    setQuery("");
    if (focus) btn.current?.focus();
  };
  const pick = (c) => {
    update({ ...parts, country: c });
    close(true);
  };

  useEffect(() => {
    if (!open) return;
    search.current?.focus();
    const onDown = (e) => !box.current?.contains(e.target) && close();
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const option = (c) => (
    <li key={c} role="option" aria-selected={c === parts.country}>
      <button type="button" className={`tel__opt${c === parts.country ? " is-on" : ""}`} onClick={() => pick(c)}>
        <Flag code={c} />
        <span className="tel__name">{name(c)}</span>
        <span className="tel__dial">+{COUNTRIES[c]}</span>
      </button>
    </li>
  );

  return (
    <div className="tel" dir="ltr" ref={box}>
      <button
        ref={btn}
        type="button"
        className="tel__cc"
        aria-label={`${M("ccLabel")}: ${name(parts.country)} +${COUNTRIES[parts.country]}`}
        title={name(parts.country)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-invalid={invalid || undefined}
        onClick={() => (open ? close() : setOpen(true))}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <Flag code={parts.country} />
        <span>+{COUNTRIES[parts.country]}</span>
        <svg viewBox="0 0 24 24" aria-hidden className="tel__chev">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      <input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        maxLength={20}
        placeholder={placeholder}
        value={parts.number}
        aria-invalid={invalid || undefined}
        onChange={(e) => {
          const typed = e.target.value;
          // A pasted full number ("+971 50…" / "00971…") switches the country
          update(/^\s*(\+|00)/.test(typed) ? splitPhone(typed) : { ...parts, number: typed });
        }}
      />
      {open && (
        <div
          className="tel__pop"
          dir={lang === "ar" ? "rtl" : "ltr"}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              close(true);
            }
          }}
        >
          <input
            ref={search}
            type="search"
            className="tel__search"
            value={query}
            aria-label={M("ccSearch")}
            placeholder={M("ccSearch")}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                const first = top[0] ?? others[0];
                if (first) pick(first);
              }
            }}
          />
          <ul id={listId} role="listbox" aria-label={M("ccLabel")} className="tel__list">
            {top.map(option)}
            {top.length > 0 && others.length > 0 && <li role="separator" className="tel__sep" />}
            {others.map(option)}
            {top.length + others.length === 0 && <li className="tel__none">{M("ccNone")}</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
