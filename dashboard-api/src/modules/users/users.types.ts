import type { Stamp, StampRow } from "@/lib/stamp";
import type { Role } from "@/modules/roles/roles.types";
import type { USER_STATUSES } from "@/config/constants";

export type UserStatus = (typeof USER_STATUSES)[number];

/** A users row joined with its role (see USER_SELECT). */
export interface UserRow extends StampRow {
  id: string;
  name: string;
  email: string;
  status: UserStatus;
  role_id: string | null;
  created_at: Date;
  last_login_at: Date | null;
  two_factor_enabled: boolean;
  name_ar: string;
  title_en: string;
  title_ar: string;
  phone: string;
  created_by_name: string | null;
  open_requests: number;
  role_key: string | null;
  role_name_en: string | null;
  role_name_ar: string | null;
  role_description_en: string | null;
  role_description_ar: string | null;
  role_status: "active" | "inactive" | "deleted" | null;
}

/** What the API returns for an admin. Never includes the password hash. */
export interface User {
  stamp: Stamp;
  id: string;
  name: string;
  email: string;
  roleId: string | null;
  status: UserStatus;
  createdAt: string | null;
  lastLoginAt: string | null;
  /** Two-step verification is on */
  twoFactorEnabled: boolean;
  role: Role | null;
  nameAr: string;
  titleEn: string;
  titleAr: string;
  /** The job title in the request's language */
  title: string;
  phone: string;
  createdBy: string | null;
  /** Requests assigned to them that aren't closed */
  openRequests: number;
}

/** An admin's profile besides name and email (the prototype's Admin Team) */
export interface UserProfile {
  nameAr?: string;
  titleEn?: string;
  titleAr?: string;
  phone?: string;
}
