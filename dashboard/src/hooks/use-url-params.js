"use client";

import { useCallback } from "react";
import { useSearchParams } from "next/navigation";

/**
 * Page state kept in the address bar (an open drawer, a tab), so it can be linked to and survives a
 * reload. `set({ open: id, stage: null })`: null or "" removes a key. Replaces the entry (Back leaves the page).
 */
export function useUrlParams() {
  const params = useSearchParams();
  const set = useCallback((changes) => {
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(changes)) value ? next.set(key, value) : next.delete(key);
    const query = next.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  }, []);
  return { get: (key) => params.get(key), set };
}
