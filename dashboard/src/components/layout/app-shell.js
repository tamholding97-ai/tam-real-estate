"use client";

import { useEffect, useState } from "react";
import { useInquirySummary } from "@/features/inquiries/hooks/use-inquiries";
import { usePathname } from "@/i18n/navigation";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

export function AppShell({ children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const inquiries = useInquirySummary();

  // Escape closes the menu drawer (narrow screens)
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <div className="min-h-dvh">
      {/* Counts beside menu items (nav-items.js `badge`); chats come with their page */}
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} badges={{ inquiries: inquiries.data?.new ?? 0 }} />
      <div
        className={`bg-scrim fixed inset-0 z-[45] transition-[opacity,visibility] duration-300 rail:hidden ${menuOpen ? "visible opacity-100" : "invisible opacity-0"}`}
        onClick={() => setMenuOpen(false)}
        aria-hidden
      />
      <div className="flex min-h-dvh min-w-0 flex-col rail:ms-[264px]">
        <Topbar onMenu={() => setMenuOpen(true)} />
        {/* key: each page fades in, as in the prototype */}
        <main key={pathname} className="animate-view mx-auto w-full max-w-[1440px] flex-1 px-8 pb-[72px] pt-2.5 max-[760px]:px-4 max-[760px]:pb-14">
          {children}
        </main>
      </div>
    </div>
  );
}
