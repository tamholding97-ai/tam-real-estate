import { apiFetch } from "@/lib/api-client";

export const siteContentService = {
  // A website section: { key, id, data, updatedAt, updatedBy }
  section: (key) => apiFetch(`/api/v1/website/sections/${key}`),
  // Saves the whole section ({ data }); checked against its schema, kept in the history
  saveSection: (key, data) => apiFetch(`/api/v1/website/sections/${key}`, { method: "PUT", body: { data } }),
  // A list section's items (companies, fields, partners, gallery): [{ id, data, isVisible }]
  items: (section) => apiFetch(`/api/v1/website/items/${section}`),
  createItem: (section, payload) => apiFetch(`/api/v1/website/items/${section}`, { method: "POST", body: payload }),
  updateItem: (section, id, payload) => apiFetch(`/api/v1/website/items/${section}/${id}`, { method: "PATCH", body: payload }),
  orderItems: (section, ids) => apiFetch(`/api/v1/website/items/${section}/order`, { method: "PUT", body: { ids } }),
  removeItem: (section, id) => apiFetch(`/api/v1/website/items/${section}/${id}`, { method: "DELETE" }),
};
