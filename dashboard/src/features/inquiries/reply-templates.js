// The reply the team sends a client on WhatsApp or by email, written in the language of the website
// they used (not the dashboard's), from the prototype. Edit the wording here.

const TEMPLATES = {
  en: {
    viewing: "Hello {first}, this is {me} from TAM Real Estate. Thank you for your viewing request for {property}. Would {date} ({slot}) suit you? We will confirm the exact time.",
    viewingNoDate: "Hello {first}, this is {me} from TAM Real Estate. Thank you for your viewing request for {property}. When would suit you? We will confirm the exact time.",
    enquiry: "Hello {first}, this is {me} from TAM Real Estate, following up on your enquiry about {property}.",
    booked: "Hello {first}, your viewing of {property} is confirmed for {date}, {time}. {me} from TAM Real Estate will meet you there.",
    subject: "Your request about {property} – TAM Real Estate",
    slots: { morning: "morning", afternoon: "afternoon", evening: "evening" },
  },
  ar: {
    viewing: "مرحبًا {first}، معك {me} من تم العقارية. شكرًا لطلبك معاينة {property}. هل يناسبك موعد {date} ({slot})؟ سنؤكد لك الوقت بالتحديد.",
    viewingNoDate: "مرحبًا {first}، معك {me} من تم العقارية. شكرًا لطلبك معاينة {property}. ما الموعد الذي يناسبك؟ سنؤكد لك الوقت بالتحديد.",
    enquiry: "مرحبًا {first}، معك {me} من تم العقارية بخصوص استفسارك عن {property}.",
    booked: "مرحبًا {first}، تم تأكيد موعد معاينة {property} يوم {date}، {time}. بانتظارك {me} من فريق تم العقارية.",
    subject: "طلبك بخصوص {property} – تم العقارية",
    slots: { morning: "صباحًا", afternoon: "ظهرًا", evening: "مساءً" },
  },
};

const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");
const firstName = (name = "") => name.trim().split(/\s+/)[0] ?? "";

/**
 * { lang, text, subject } for a request: booked viewing, viewing request or enquiry. `me`: the admin's name.
 * `slotLabel(lang, code)`: a viewing time's label, for one added in the drop-down lists after these words.
 */
export function replyFor(q, me, slotLabel = (lang, code) => code) {
  const lang = q.locale === "ar" ? "ar" : "en";
  const tpl = TEMPLATES[lang];
  // Latin digits in Arabic too, as on the website
  const intl = lang === "ar" ? "ar-QA-u-nu-latn" : "en-GB";
  const day = (iso) => new Intl.DateTimeFormat(intl, { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${iso}T00:00:00`));
  const time = (iso, hhmm) => new Intl.DateTimeFormat(intl, { hour: "numeric", minute: "2-digit" }).format(new Date(`${iso}T${hhmm}:00`));
  const slot = (code) => tpl.slots[code] ?? slotLabel(lang, code);
  const values = { first: firstName(q.client.name), me, property: q.propertyNames?.[lang] ?? q.property };
  let text;
  if (q.stage === "scheduled" && q.schedule)
    text = fill(tpl.booked, { ...values, date: day(q.schedule.date), time: q.schedule.time ? time(q.schedule.date, q.schedule.time) : slot(q.schedule.slot) });
  else if (q.kind === "viewing" && q.preferredDate) text = fill(tpl.viewing, { ...values, date: day(q.preferredDate), slot: slot(q.timeSlot) });
  else if (q.kind === "viewing") text = fill(tpl.viewingNoDate, values);
  else text = fill(tpl.enquiry, values);
  return { lang, text, subject: fill(tpl.subject, values) };
}

/** wa.me wants the number in international form without "+" or spaces; Qatari 8-digit numbers get 974 */
export function whatsappNumber(phone = "") {
  const digits = phone.replace(/\D/g, "");
  return digits.length === 8 ? `974${digits}` : digits.replace(/^00/, "");
}
