"use client";

import { forwardRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/cn";
import { controlClass } from "./control-class";

/** A password box with the eye button that shows what was typed (the text is always left-to-right). */
export const PasswordInput = forwardRef(function PasswordInput({ className, ...props }, ref) {
  const t = useTranslations("common");
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <input ref={ref} type={shown ? "text" : "password"} dir="ltr" className={cn(controlClass, "pe-[50px] rtl:pe-3.5 rtl:ps-[50px]", className)} {...props} />
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        aria-label={t(shown ? "hidePassword" : "showPassword")}
        aria-pressed={shown}
        className="absolute end-1.5 top-1/2 grid size-[38px] -translate-y-1/2 place-items-center rounded-[10px] text-muted hover:text-brand aria-pressed:text-brand"
      >
        {shown ? <EyeOff className="size-[19px]" strokeWidth={1.6} /> : <Eye className="size-[19px]" strokeWidth={1.6} />}
      </button>
    </div>
  );
});
