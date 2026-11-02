import { remove, update } from "@/modules/users/users.controller";

export const PATCH = update;
export const DELETE = remove;
export const dynamic = "force-dynamic";
