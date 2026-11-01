import { apiFetch } from "@/lib/api-client";

export const propertiesService = {
  // The projects with occupancy (from their unit counts per kind) and units per status
  projects: () => apiFetch("/api/v1/properties/projects"),
  // { id, nameEn?, nameAr?, locationEn?, locationAr?, kind?, mix?: [{ kind, total, occupied }] }
  updateProject: ({ id, ...payload }) =>
    apiFetch(`/api/v1/properties/projects/${id}`, { method: "PATCH", body: payload }),
  // Filters: projectId, status, type, search (unit code). sortBy: code | project | size | rent | status | updatedAt
  units: (query = {}) => apiFetch("/api/v1/properties/units", { query }),
  // { projectId, code, type, bedrooms, sizeSqm, rentMonthly, salePrice, status, notes }
  createUnit: (payload) => apiFetch("/api/v1/properties/units", { method: "POST", body: payload }),
  updateUnit: ({ id, ...payload }) =>
    apiFetch(`/api/v1/properties/units/${id}`, { method: "PATCH", body: payload }),
  // Deleted (kept in the database)
  deleteUnit: (id) => apiFetch(`/api/v1/properties/units/${id}`, { method: "DELETE" }),
};

export const listingsService = {
  // The website's properties in "Recommended" order, and the projects to link them to
  list: () => apiFetch("/api/v1/website/listings"),
  get: (id) => apiFetch(`/api/v1/website/listings/${id}`),
  // { slug, nameEn, nameAr } -> a hidden listing to fill in
  create: (payload) => apiFetch("/api/v1/website/listings", { method: "POST", body: payload }),
  // Any field of the property page; live on the website when saved
  update: ({ id, ...payload }) =>
    apiFetch(`/api/v1/website/listings/${id}`, { method: "PATCH", body: payload }),
  remove: (id) => apiFetch(`/api/v1/website/listings/${id}`, { method: "DELETE" }),
  // A hidden copy ("Copy of …") to start a similar property from
  duplicate: (id) => apiFetch(`/api/v1/website/listings/${id}/duplicate`, { method: "POST" }),
  order: (ids) => apiFetch("/api/v1/website/listings/order", { method: "PUT", body: { ids } }),
};
