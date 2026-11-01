import { apiFetch } from "@/lib/api-client";

export const articlesService = {
  // The blog's articles, the featured one first
  list: () => apiFetch("/api/v1/website/articles"),
  get: (id) => apiFetch(`/api/v1/website/articles/${id}`),
  // { category, titleEn, titleAr, excerptEn, excerptAr, bodyEn, bodyAr, readMinutes, cover, isVisible, isFeatured }
  create: (payload) => apiFetch("/api/v1/website/articles", { method: "POST", body: payload }),
  // Any of the fields; live on the website when saved
  update: ({ id, ...payload }) => apiFetch(`/api/v1/website/articles/${id}`, { method: "PATCH", body: payload }),
  remove: (id) => apiFetch(`/api/v1/website/articles/${id}`, { method: "DELETE" }),
};
