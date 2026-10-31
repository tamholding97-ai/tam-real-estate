import { apiDownload, apiFetch } from "@/lib/api-client";

export const inquiriesService = {
  // Filters: search (name, email, phone, ref, property, message), stage (new | contacted | scheduled | closed),
  // kind (viewing | enquiry), listing (id), assignee (me | none | an admin's id). Answers with counts per stage.
  list: (query = {}) => apiFetch("/api/v1/inquiries", { query }),
  // The same filters, the whole list as a CSV download
  exportCsv: (query = {}) =>
    apiDownload("/api/v1/inquiries", { query: { ...query, format: "csv", page: undefined, pageSize: undefined }, filename: `inquiries-${new Date().toISOString().slice(0, 10)}.csv` }),
  // { new }: the menu's count
  summary: () => apiFetch("/api/v1/inquiries/summary"),
  // { team: [{ id, name }] (active admins to assign to), listings: [{ id, name }] (for the filter) }
  options: () => apiFetch("/api/v1/inquiries/options"),
  // The request, its client, property, notes and history
  get: (id) => apiFetch(`/api/v1/inquiries/${id}`),
  markContacted: (id) => apiFetch(`/api/v1/inquiries/${id}/contacted`, { method: "POST" }),
  // { date, slot, time?, withId, note? }
  schedule: (id, payload) => apiFetch(`/api/v1/inquiries/${id}/schedule`, { method: "POST", body: payload }),
  // { outcome, note? }
  close: (id, payload) => apiFetch(`/api/v1/inquiries/${id}/close`, { method: "POST", body: payload }),
  reopen: (id) => apiFetch(`/api/v1/inquiries/${id}/reopen`, { method: "POST" }),
  // userId: an admin's id, or null for nobody
  assign: (id, userId) => apiFetch(`/api/v1/inquiries/${id}/assignee`, { method: "PUT", body: { userId } }),
  addNote: (id, body) => apiFetch(`/api/v1/inquiries/${id}/notes`, { method: "POST", body: { body } }),
  remove: (id) => apiFetch(`/api/v1/inquiries/${id}`, { method: "DELETE" }),
};
