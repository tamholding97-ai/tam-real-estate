import { apiFetch } from "@/lib/api-client";

export const listsService = {
  // Every drop-down list: { ptype: [{ code, en, ar, isActive, used }], loc: […], … }
  all: () => apiFetch("/api/v1/lists"),
  // A list's choices in order ({ code?, en, ar, isActive }; a new one has no code) -> the saved list
  save: (key, items) => apiFetch(`/api/v1/lists/${key}`, { method: "PUT", body: { items } }),
};
