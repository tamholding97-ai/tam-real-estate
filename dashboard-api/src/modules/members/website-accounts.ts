import { z } from "zod";
import { audit } from "@/lib/audit";
import { queryOne, withTransaction } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { hashPassword } from "@/lib/password";
import { ok } from "@/lib/response";
import { parseBody, route } from "@/middleware/route";
import { isUuid } from "@/utils/validation";
import { getMember } from "./members";

// TAM website accounts (brief §4, Website accounts): unlock after too many wrong passwords, and set a
// new password (the website's "Forgot password?" sends visitors to the team). "Add as a client"
// comes with the Clients module.

// Website rule: 8+ characters (bcrypt reads the first 72 bytes)
const passwordBody = z.object({
  password: z.string().min(8, "Password must be at least 8 characters").max(72).refine((v) => v === v.trim(), "No spaces at either end"),
});

const notFound = () => new AppError("MEMBER_NOT_FOUND", "Member not found");

// POST /api/v1/members/:id/unlock -> the member
export const unlock = route<{ id: string }>(
  async ({ req, params, user }) => {
    const row = isUuid(params.id)
      ? await queryOne<{ name: string }>(`UPDATE members SET failed_logins = 0, locked_until = NULL WHERE id = $1 RETURNING name`, [params.id])
      : null;
    if (!row) throw notFound();
    await audit(req, user.id, { action: "member.unlock", entityType: "member", entityId: params.id, summary: row.name });
    return ok(await getMember(params.id));
  },
  { permission: "members.manage" },
);

// POST /api/v1/members/:id/password  { password } -> the member
// Sets a new password (told to the visitor by phone), unlocks the account and signs it out everywhere.
export const setPassword = route<{ id: string }>(
  async ({ req, params, user }) => {
    const { password } = await parseBody(req, passwordBody, { password: "WEAK_PASSWORD" });
    if (!isUuid(params.id)) throw notFound();
    const hash = await hashPassword(password);
    await withTransaction(async (tx) => {
      const row = await queryOne<{ name: string; status: string }>(`SELECT name, status FROM members WHERE id = $1 FOR UPDATE`, [params.id], tx);
      if (!row) throw notFound();
      if (row.status === "deleted") throw new AppError("MEMBER_DELETED", "This member deleted their account");
      await tx.query(
        `UPDATE members SET password_hash = $2, password_changed_at = now(), must_change_password = false, failed_logins = 0, locked_until = NULL
         WHERE id = $1`,
        [params.id, hash],
      );
      await tx.query(`UPDATE member_sessions SET revoked_at = now(), revoked_reason = 'password_changed' WHERE member_id = $1 AND revoked_at IS NULL`, [
        params.id,
      ]);
      // Never the password itself
      await audit(req, user.id, { action: "member.setPassword", entityType: "member", entityId: params.id, summary: row.name }, tx);
    });
    return ok(await getMember(params.id));
  },
  { permission: "members.manage" },
);
