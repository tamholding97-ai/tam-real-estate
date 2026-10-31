import { cn } from "@/lib/cn";

export function Field({ label, htmlFor, error, hint, className, children }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-[7px]", className)}>
      {label && (
        <label htmlFor={htmlFor} className="caps !text-[0.78rem] text-ink-2 [html[lang=ar]_&]:!text-[0.92rem]">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p role="alert" className="text-[13px] text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[13px] text-muted">{hint}</p>
      ) : null}
    </div>
  );
}
