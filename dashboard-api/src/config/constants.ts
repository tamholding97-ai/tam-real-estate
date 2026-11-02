export const LOCALES = ["en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];

// The role that always has every permission, can't be locked out, and alone opens the Super Admin
// section (App versions, Maintenance mode).
export const SUPER_ADMIN_ROLE = "super_admin";

// removed: taken off the team (kept, hidden, so history keeps the name)
export const USER_STATUSES = ["active", "invited", "suspended", "removed"] as const;
/** active · suspended (temporary block) · deactivated (by an admin) · deleted (by the member, in the app) */
export const MEMBER_STATUSES = ["active", "suspended", "deactivated", "deleted"] as const;
/** mobile_app: signed up in the app · admin: added from the dashboard */
export const MEMBER_SOURCES = ["website", "mobile_app", "admin"] as const;

export const PAGE_SIZE_MAX = 100;
export const LIST_LIMIT_MAX = 100;
