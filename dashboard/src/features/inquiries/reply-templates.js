// The reply the team sends a client on WhatsApp or by email, written in the language of the website
// they used (not the dashboard's): a greeting, the message in short paragraphs, then a sign-off and the
// admin's signature from My account (name, job title, phone). Edit the wording here.

const TEMPLATES = {
  en: {
    greeting: "Dear {first},",
    viewing:
      "Thank you for your viewing request for {property}.\n\nWould {date}, in the {slot}, suit you? Once you confirm, we will send you the exact time and where to meet.\n\nIf you have any questions in the meantime, just reply to this message.",
    viewingNoDate:
      "Thank you for your viewing request for {property}.\n\nPlease let us know which day and time suit you best, and we will confirm the details.\n\nIf you have any questions in the meantime, just reply to this message.",
    enquiry:
      "Thank you for your enquiry about {property}.\n\nI would be happy to help. Is there a good time to call you, or would you prefer to receive more details here?",
    booked:
      "Your viewing of {property} is confirmed for {date}, {when}.\n\nI will meet you there. If anything changes, please let us know by replying to this message.",
    at: "at {time}",
    in: "in the {slot}",
    signoff: "Kind regards,",
    company: "TAM Real Estate",
    subject: "Your request about {property} – TAM Real Estate",
    slots: { morning: "morning", afternoon: "afternoon", evening: "evening" },
  },
  ar: {
    greeting: "مرحبًا {first}،",
    viewing:
      "شكرًا لطلبك معاينة {property}.\n\nهل يناسبك يوم {date} {slot}؟ بعد تأكيدك سنرسل لك الوقت المحدد ومكان اللقاء.\n\nإن كانت لديك أي أسئلة، يسعدنا الرد عليها هنا.",
    viewingNoDate:
      "شكرًا لطلبك معاينة {property}.\n\nيرجى إخبارنا باليوم والوقت المناسبين لك، وسنؤكد لك التفاصيل.\n\nإن كانت لديك أي أسئلة، يسعدنا الرد عليها هنا.",
    enquiry: "شكرًا لاستفسارك عن {property}.\n\nيسعدني مساعدتك. هل هناك وقت مناسب للاتصال بك، أم تفضّل أن نرسل لك المزيد من التفاصيل هنا؟",
    booked: "تم تأكيد موعد معاينة {property} يوم {date} {when}.\n\nسأكون بانتظارك هناك. وإن تغيّر أي شيء، يرجى إخبارنا بالرد على هذه الرسالة.",
    at: "الساعة {time}",
    in: "{slot}",
    signoff: "مع خالص التحية،",
    company: "تم العقارية",
    subject: "طلبك بخصوص {property} – تم العقارية",
    slots: { morning: "صباحًا", afternoon: "ظهرًا", evening: "مساءً" },
  },
};

// The website's address for the signature ("tam.com.qa"), without the scheme
const SITE = (process.env.NEXT_PUBLIC_WEBSITE_URL || "").replace(/^https?:\/\//, "").replace(/\/$/, "");

const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");
const firstName = (name = "") => name.trim().split(/\s+/)[0] ?? "";

/** The sign-off and signature lines; details the admin hasn't filled in My account are left out */
function signature(tpl, lang, me) {
  const name = (lang === "ar" ? me.nameAr || me.name : me.name) || "";
  const title = lang === "ar" ? me.titleAr || me.titleEn : me.titleEn || me.titleAr;
  const site = SITE && !SITE.startsWith("localhost") ? SITE : "";
  return [tpl.signoff, name, title, tpl.company, me.phone, site].filter(Boolean).join("\n");
}

/**
 * { lang, text, subject } for a request: booked viewing, viewing request or enquiry. `me`: the signed-in
 * admin ({ name, nameAr, titleEn, titleAr, phone }). `slotLabel(lang, code)`: a viewing time's label,
 * for one added in the drop-down lists after these words.
 */
export function replyFor(q, me = {}, slotLabel = (lang, code) => code) {
  const lang = q.locale === "ar" ? "ar" : "en";
  const tpl = TEMPLATES[lang];
  // Latin digits in Arabic too, as on the website
  const intl = lang === "ar" ? "ar-QA-u-nu-latn" : "en-GB";
  const day = (iso) => new Intl.DateTimeFormat(intl, { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${iso}T00:00:00`));
  const time = (iso, hhmm) => new Intl.DateTimeFormat(intl, { hour: "numeric", minute: "2-digit" }).format(new Date(`${iso}T${hhmm}:00`));
  const slot = (code) => tpl.slots[code] ?? (lang === "en" ? slotLabel(lang, code).toLowerCase() : slotLabel(lang, code));
  const values = { first: firstName(q.client.name), property: q.propertyNames?.[lang] ?? q.property };
  let body;
  if (q.stage === "scheduled" && q.schedule) {
    const s = q.schedule;
    const when = s.time ? fill(tpl.at, { time: time(s.date, s.time) }) : fill(tpl.in, { slot: slot(s.slot) });
    body = fill(tpl.booked, { ...values, date: day(s.date), when });
  } else if (q.kind === "viewing" && q.preferredDate) body = fill(tpl.viewing, { ...values, date: day(q.preferredDate), slot: slot(q.timeSlot) });
  else if (q.kind === "viewing") body = fill(tpl.viewingNoDate, values);
  else body = fill(tpl.enquiry, values);
  const greeting = values.first ? fill(tpl.greeting, values) : tpl.greeting.replace(/\s*\{first\}/, "");
  return { lang, text: [greeting, body, signature(tpl, lang, me)].join("\n\n"), subject: fill(tpl.subject, values) };
}

/** wa.me wants the number in international form without "+" or spaces; Qatari 8-digit numbers get 974 */
export function whatsappNumber(phone = "") {
  const digits = phone.replace(/\D/g, "");
  return digits.length === 8 ? `974${digits}` : digits.replace(/^00/, "");
}
