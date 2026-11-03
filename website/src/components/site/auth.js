"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { accountApi } from "@/lib/account-api";

// The signed-in visitor (website account), shared by the menu bar, the property pages and the account
// page. Sign-in is an httpOnly cookie; this only remembers who it belongs to.

const AuthContext = createContext({ user: null, ready: false, setUser: () => {}, refresh: async () => {} });

export function AuthProvider({ locale, children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    const r = await accountApi.session(locale);
    setUser(r.ok ? r.data.user : null);
    setReady(true);
  }, [locale]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(() => ({ user, ready, setUser, refresh }), [user, ready, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

/** A request waiting for sign-in: { kind: "viewing" | "enquiry", pid } (the draft's PENDING) */
const PENDING_KEY = "tam-pending";
export const pending = {
  get() {
    try {
      return JSON.parse(sessionStorage.getItem(PENDING_KEY) || "null");
    } catch {
      return null;
    }
  },
  set(v) {
    try {
      if (v) sessionStorage.setItem(PENDING_KEY, JSON.stringify(v));
      else sessionStorage.removeItem(PENDING_KEY);
    } catch {}
  },
};
