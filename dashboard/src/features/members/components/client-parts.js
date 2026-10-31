"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";

/** active · locked (8 wrong passwords) · disabled (suspended or deactivated) · deleted */
export const clientState = (m) => (m.status === "deleted" ? "deleted" : m.status !== "active" ? "disabled" : m.locked ? "locked" : "active");
const STATE_TONE = { active: "success", locked: "warning", disabled: "danger", deleted: "neutral" };

export function ClientStatePill({ member }) {
  const t = useTranslations("clients.views");
  const tm = useTranslations("members.status");
  const state = clientState(member);
  return (
    <Badge tone={STATE_TONE[state]} dot>
      {state === "deleted" ? tm("deleted") : t(state)}
    </Badge>
  );
}
