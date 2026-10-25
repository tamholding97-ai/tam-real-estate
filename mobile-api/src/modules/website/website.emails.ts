import { APP_NAME } from "@/config/brand";
import { env } from "@/config/env";
import { escapeHtml, sendMail, type Mail } from "@/lib/mailer";

// Emails to the TAM team (LEADS_EMAIL_TO, brief: info@tam.com.qa) about what visitors send from the
// website. Always in English: they go to the office inbox.

const SLOTS: Record<string, string> = { morning: "Morning", afternoon: "Afternoon", evening: "Evening" };

function build(subject: string, intro: string, rows: [string, string | null | undefined][]): Mail {
  const shown = rows.filter(([, v]) => v);
  const text = `${intro}\n\n${shown.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n— ${APP_NAME.en} website`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#17344A">
<p>${escapeHtml(intro)}</p>
<table cellpadding="6" style="border-collapse:collapse">${shown
    .map(
      ([k, v]) =>
        `<tr><td style="color:#46637A;vertical-align:top">${escapeHtml(k)}</td><td style="white-space:pre-line">${escapeHtml(String(v))}</td></tr>`,
    )
    .join("")}</table>
<p style="color:#768FA2;font-size:12px">${escapeHtml(APP_NAME.en)} website</p></div>`;
  return { to: env().LEADS_EMAIL_TO, subject, text, html };
}

export function sendRequestEmail(input: {
  ref: string;
  kind: "viewing" | "enquiry";
  propertyName: string;
  preferredDate: string | null;
  timeSlot: string | null;
  message: string | null;
  member: { name: string; email: string | null; phone: string | null };
}) {
  const what = input.kind === "viewing" ? "Viewing request" : "Property enquiry";
  return sendMail(
    build(`${what} ${input.ref}: ${input.propertyName}`, `New ${what.toLowerCase()} from the website.`, [
      ["Reference", input.ref],
      ["Property", input.propertyName],
      ["Date", input.preferredDate],
      ["Time", input.timeSlot ? SLOTS[input.timeSlot] : null],
      ["Name", input.member.name],
      ["Email", input.member.email],
      ["Phone", input.member.phone],
      ["Message", input.message],
    ]),
  );
}

export function sendDownloadEmail(input: { documentTitle: string; name: string; email: string; phone: string }) {
  return sendMail(
    build(`Download: ${input.documentTitle} by ${input.name}`, `${input.name} downloaded "${input.documentTitle}" from the website.`, [
      ["Document", input.documentTitle],
      ["Name", input.name],
      ["Email", input.email],
      ["Phone", input.phone],
    ]),
  );
}
