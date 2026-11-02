import { me, updateMe } from "@/modules/auth/auth.controller";

export const GET = me;
export const PATCH = updateMe;
export const dynamic = "force-dynamic";
