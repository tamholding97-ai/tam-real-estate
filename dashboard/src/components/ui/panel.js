import { cn } from "@/lib/cn";

export function Panel({ className, children, ...props }) {
  return (
    <section className={cn("min-w-0 rounded-[var(--radius-panel)] border border-line bg-surface shadow-[var(--shadow-panel)]", className)} {...props}>
      {children}
    </section>
  );
}

export function PanelHeader({ title, description, actions, className }) {
  return (
    <header className={cn("flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6", className)}>
      <div>
        <h2 className="font-display text-[1.2rem] leading-tight text-ink">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions}
    </header>
  );
}
