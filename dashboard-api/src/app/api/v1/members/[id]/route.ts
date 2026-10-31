import { changeStatus, get, update } from "@/modules/members/members";

export const GET = get;
export const PUT = update;
export const PATCH = changeStatus;
export const dynamic = "force-dynamic";
