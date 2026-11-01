import { cn } from "@/lib/cn";

// Used for empty and error states: say what happened and what to do next.
export function StateMessage({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cn("flex flex-col items-center gap-2.5 px-6 py-12 text-center text-ink-2", className)}>
      {Icon && (
        <span className="mb-1 grid size-[52px] place-items-center rounded-full bg-brand-soft text-brand">
          <Icon className="size-6" aria-hidden />
        </span>
      )}
      <p className="font-display text-[1.3rem] text-ink">{title}</p>
      {description && <p className="max-w-[46ch] text-[0.94rem]">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
