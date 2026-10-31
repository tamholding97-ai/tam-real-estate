"use client";

import { cva } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { useTooltip } from "./tooltip";

// The prototype's buttons: pills with small uppercase labels (not in Arabic); the solid one sweeps a
// gradient in from the reading start on hover
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full border border-transparent font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-300 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4",
  {
    variants: {
      variant: {
        primary:
          "btn-sweep bg-brand text-on-brand shadow-[0_14px_28px_-16px_rgb(9_74_106/0.7)] hover:-translate-y-px",
        secondary: "border-line-2 bg-surface text-brand hover:border-brand hover:bg-brand hover:text-on-brand",
        ghost: "text-brand hover:bg-brand-soft",
        danger: "border-danger-soft bg-danger-soft text-danger hover:border-danger hover:bg-danger hover:text-surface",
      },
      size: {
        sm: "h-[34px] px-4 text-[0.72rem] uppercase tracking-[0.1em] [html[lang=ar]_&]:text-[0.86rem] [html[lang=ar]_&]:font-semibold",
        md: "h-[42px] px-5 text-[0.8rem] uppercase tracking-[0.1em] [html[lang=ar]_&]:text-[0.92rem] [html[lang=ar]_&]:font-semibold",
        icon: "size-9 [&_svg]:size-[17px]",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

/**
 * `tooltip` shows on hover and keyboard focus. Icon-only buttons use their aria-label by default,
 * so every button that has no visible text still explains itself.
 */
export function Button({ className, variant, size, loading = false, disabled, children, type = "button", tooltip, ...props }) {
  const { triggerProps, bubble } = useTooltip(tooltip ?? (size === "icon" ? props["aria-label"] : undefined));
  const handlers = Object.fromEntries(
    Object.entries(triggerProps).map(([key, handler]) => [
      key,
      typeof handler === "function"
        ? (event) => {
            props[key]?.(event);
            handler(event);
          }
        : handler,
    ]),
  );
  return (
    <>
      <button
        type={type}
        className={cn(buttonVariants({ variant, size }), className)}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
        {...handlers}
      >
        {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {children}
      </button>
      {bubble}
    </>
  );
}
