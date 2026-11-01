"use client";

import { cn } from "@/lib/cn";
import { Tooltip } from "./tooltip";

/**
 * Pill tabs for filtering a list by status (Card Requests, Members).
 * `options`: [{ value, label, tooltip? }]; "" is "All".
 */
export function StatusTabs({ label, options, value, onChange }) {
  return (
    // The prototype's segmented control: a tray with the chosen tab raised in white
    <div role="tablist" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-[14px] border border-line bg-surface-3 p-1">
      {options.map((option) => (
        <Tooltip key={option.value || "all"} content={option.tooltip}>
          <button
            type="button"
            role="tab"
            aria-selected={value === option.value}
            onClick={() => onChange(option.value)}
            className={cn(
              "h-9 rounded-[10px] px-3.5 text-[0.88rem] font-semibold transition-[color,background-color,box-shadow] duration-200",
              value === option.value ? "bg-surface text-brand shadow-[0_6px_14px_-8px_rgb(6_48_74/0.45)]" : "text-ink-2 hover:text-ink",
            )}
          >
            {option.label}
          </button>
        </Tooltip>
      ))}
    </div>
  );
}
