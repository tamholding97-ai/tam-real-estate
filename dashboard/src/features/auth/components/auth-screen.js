import { getTranslations } from "next-intl/server";
import { Check } from "lucide-react";
import { LanguageSwitcher } from "@/components/layout/language-switcher";

/**
 * The signed-out layout, from the prototype's sign-in (prototype/dashboard/js/sign-in.js): the form in
 * a card on the ice background, and a Lusail photo with what the dashboard is for on large screens.
 */
export async function AuthScreen({ title, subtitle, children }) {
  const t = await getTranslations("auth");

  return (
    <div className="grid min-h-dvh bg-paper lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <main className="bg-glow relative flex flex-col items-center justify-center gap-[18px] px-6 pb-6 pt-[84px]">
        <div className="absolute inset-x-6 top-5 flex items-center justify-between gap-3">
          <span>
            {/* eslint-disable-next-line @next/next/no-img-element -- small local files */}
            <img src="/img/logo.webp" alt={t("brandName")} width={440} height={252} className="logo-light h-[46px] w-auto" />
            {/* eslint-disable-next-line @next/next/no-img-element -- small local files */}
            <img src="/img/white.webp" alt={t("brandName")} width={440} height={252} className="logo-dark h-[46px] w-auto" />
          </span>
          <LanguageSwitcher />
        </div>

        <div className="animate-rise w-full max-w-[460px] rounded-[26px] border border-line bg-surface p-[clamp(22px,2.6vw,32px)] shadow-[var(--shadow-float)]">
          <p className="caps inline-flex items-center gap-[0.65em] rounded-full border border-line bg-surface-2 py-[0.5em] pe-[1em] ps-[0.85em] !text-[0.74rem] !tracking-[0.18em] text-brand before:size-2 before:rounded-full before:bg-gold before:shadow-[0_0_0_4px_rgb(18_180_201/0.2)] before:content-[''] [html[lang=ar]_&]:!text-[0.9rem]">
            {t("eyebrow")}
          </p>
          <h1 className="font-display mt-3.5 text-[clamp(1.7rem,1.3rem+1vw,2.1rem)] leading-[1.12] text-balance text-ink">{title}</h1>
          {subtitle && <p className="mb-[18px] mt-2 text-ink-2">{subtitle}</p>}
          {children}
        </div>

        <a
          href="https://sayndtech.com"
          target="_blank"
          rel="noopener"
          className="caps flex items-center gap-2.5 !tracking-[0.2em] text-muted [html[lang=ar]_&]:!text-[0.85rem]"
        >
          <span>{t("madeBy")}</span>
          {/* eslint-disable-next-line @next/next/no-img-element -- a small local file */}
          <img src="/img/saynd.webp" alt="sayndtech" width={560} height={194} className="h-[22px] w-auto" />
        </a>
      </main>

      <aside className="relative hidden min-h-full overflow-hidden bg-[#0b3d5a] lg:block" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element -- a local photo, shown large */}
        <img src="/img/login.webp" alt="" className="animate-slow-zoom absolute inset-0 size-full object-cover object-[60%_50%]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(3_26_40/0.25)_0%,rgb(3_26_40/0.35)_40%,rgb(3_26_40/0.9)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 grid gap-4 p-[clamp(28px,4vw,56px)] text-white before:h-0.5 before:w-16 before:rounded-sm before:bg-[image:var(--prism-light)] before:content-['']">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small local file */}
          <img src="/img/white.webp" alt="" width={440} height={252} className="h-auto w-[150px]" />
          <h2 className="font-display max-w-[17ch] text-[clamp(1.9rem,1.2rem+2vw,2.9rem)] leading-[1.12] text-balance text-white">{t("visualTitle")}</h2>
          <ul className="grid gap-2.5">
            {["visual1", "visual2", "visual3"].map((key) => (
              <li key={key} className="flex items-center gap-3 text-white/90">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[rgb(18_180_201/0.9)] text-white">
                  <Check className="size-[15px]" strokeWidth={2} />
                </span>
                <span>{t(key)}</span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
