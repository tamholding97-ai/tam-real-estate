import { z } from "zod";
import { email, personName, phone } from "@/utils/validation";

// The website's forms (tam.com.qa). Same rules as the website's own checks (brief §3).

/** Website passwords: 8+ characters (brief), at most 72 (bcrypt reads the first 72 bytes). */
const websitePassword = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password can't be longer than 72 characters")
  .refine((v) => v === v.trim(), "Password can't start or end with a space");

// Create account: full name, email, phone, password and consent to be contacted (all required)
export const websiteRegisterBody = z.object({
  name: personName,
  email,
  phone,
  password: websitePassword,
  consent: z.literal(true, { errorMap: () => ({ message: "Consent is required" }) }),
  // Keep me signed in (30 days); off: until the browser is closed
  remember: z.boolean().optional().default(true),
});

export const websiteLoginBody = z.object({
  email,
  password: z.string().min(1, "Password is required").max(200),
  remember: z.boolean().optional().default(false),
});

const property = {
  propertySlug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9-]{0,99}$/, "Invalid property"),
  // Ignored: the name is taken from the listing (older pages still send it)
  propertyName: z.string().trim().max(200).optional(),
};

/** Viewing: a day (today or later, checked in the service) and a part of the day; message optional. */
const viewingBody = z.object({
  kind: z.literal("viewing"),
  ...property,
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date format YYYY-MM-DD"),
  // A code of the "Viewing times" drop-down list (checked in the service)
  timeSlot: z.string().trim().regex(/^[a-z][a-z0-9]{1,29}$/, "Choose a time of day"),
  message: z.string().trim().max(2000).optional().transform((v) => v || null),
});

/** Enquiry: the message is required. */
const enquiryBody = z.object({
  kind: z.literal("enquiry"),
  ...property,
  message: z.string().trim().min(1, "Message is required").max(2000),
});

export const propertyRequestBody = z.discriminatedUnion("kind", [viewingBody, enquiryBody]);

// Company profile download: name, email and phone are all required (no account needed)
export const documentDownloadBody = z.object({ name: personName, email, phone });

export type WebsiteRegisterBody = z.infer<typeof websiteRegisterBody>;
export type WebsiteLoginBody = z.infer<typeof websiteLoginBody>;
export type PropertyRequestBody = z.infer<typeof propertyRequestBody>;
export type DocumentDownloadBody = z.infer<typeof documentDownloadBody>;
