import { z } from "zod";
import { email, strongPassword } from "@/utils/validation";

export const loginBody = z.object({
  email,
  password: z.string().min(1, "Password is required").max(200),
});

export type LoginBody = z.infer<typeof loginBody>;

export const changePasswordBody = z.object({
  currentPassword: z.string().min(1, "Current password is required").max(200),
  newPassword: strongPassword,
});

export const forgotPasswordBody = z.object({ email });

export const resetPasswordBody = z.object({
  /** From the link in the email */
  token: z.string().trim().min(20, "Invalid link").max(200),
  newPassword: strongPassword,
});

// The invited admin sets their first password from the emailed link
export const acceptInviteBody = resetPasswordBody;

export type ChangePasswordBody = z.infer<typeof changePasswordBody>;
export type AcceptInviteBody = z.infer<typeof acceptInviteBody>;
export type ForgotPasswordBody = z.infer<typeof forgotPasswordBody>;
export type ResetPasswordBody = z.infer<typeof resetPasswordBody>;

// My account: your own name, Arabic name, job title and phone
export const updateMeBody = z
  .object({
    name: z.string().trim().min(2, "Name is required").max(120).optional(),
    nameAr: z.string().trim().max(100).optional(),
    titleEn: z.string().trim().max(80).optional(),
    titleAr: z.string().trim().max(80).optional(),
    phone: z
      .string()
      .trim()
      .max(30)
      .refine((p) => p === "" || (/^\+?[\d\s()-]{7,}$/.test(p) && p.replace(/\D/g, "").length >= 7), "Use a phone number like +974 5555 1234")
      .optional(),
  })
  .refine((b) => Object.values(b).some((x) => x !== undefined), "Nothing to update");
