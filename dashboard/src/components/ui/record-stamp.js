"use client";

import { Fragment } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { History } from "lucide-react";
import { cn } from "@/lib/cn";

// "Added by Alaa · 3 Nov 2026, 10:24 · Last changed by Sara · 4 Nov 2026, 09:10": who added a record and
// who changed it last, from the API's `stamp` ({ createdAt, createdBy, updatedAt, updatedBy }).
// `created: false` leaves out the "Added" part (clients and requests come from the website).

// A change within a minute of adding it is the adding itself
const SAME_MOMENT_MS = 60_000;

// Names and dates keep their own direction (an English name in an Arabic sentence)
const tags = { n: (chunks) => <bdi>{chunks}</bdi>, d: (chunks) => <bdi>{chunks}</bdi> };

export function RecordStamp({ stamp, created = true, className }) {
  const t = useTranslations("stamp");
  const format = useFormatter();
  if (!stamp) return null;
  const when = (iso) => format.dateTime(new Date(iso), { dateStyle: "medium", timeStyle: "short" });
  const parts = [];
  if (created && stamp.createdAt)
    parts.push(
      stamp.createdBy ? t.rich("addedBy", { ...tags, who: stamp.createdBy, when: when(stamp.createdAt) }) : t.rich("added", { ...tags, when: when(stamp.createdAt) }),
    );
  const changed =
    stamp.updatedAt && (!stamp.createdAt || Date.parse(stamp.updatedAt) - Date.parse(stamp.createdAt) > SAME_MOMENT_MS || (!created && stamp.updatedBy));
  if (changed)
    parts.push(
      stamp.updatedBy ? t.rich("changedBy", { ...tags, who: stamp.updatedBy, when: when(stamp.updatedAt) }) : t.rich("changed", { ...tags, when: when(stamp.updatedAt) }),
    );
  if (!parts.length) return null;
  return (
    <p className={cn("flex items-start gap-1.5 text-[0.78rem] leading-snug text-muted", className)}>
      <History className="mt-px size-3.5 shrink-0" aria-hidden />
      <span>
        {parts.map((part, i) => (
          <Fragment key={i}>
            {i > 0 && " · "}
            {part}
          </Fragment>
        ))}
      </span>
    </p>
  );
}
