import { cva } from "class-variance-authority";
import { cn } from "@/lib/cn";

// The prototype's pills: a soft fill with the same colour's text
const badgeVariants = cva("inline-flex min-h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.78rem] font-semibold leading-tight", {
  variants: {
    tone: {
      neutral: "bg-surface-3 text-ink-2",
      success: "bg-success-soft text-success",
      warning: "bg-warning-soft text-warning",
      danger: "bg-danger-soft text-danger",
      brand: "bg-brand-soft text-brand",
      teal: "bg-gold-soft text-gold-ink",
      violet: "bg-violet-soft text-violet",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export function Badge({ tone, className, dot = false, children }) {
  return (
    <span className={cn(badgeVariants({ tone }), className)}>
      {dot && <span className="size-1.5 rounded-full bg-current opacity-90" aria-hidden />}
      {children}
    </span>
  );
}
