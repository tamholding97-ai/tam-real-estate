import { apiDownload, apiFetch } from "@/lib/api-client";

export const documentsService = {
  // The Company Profile documents, in the website's order, with download counts
  list: () => apiFetch("/api/v1/website/documents"),
  // { file, titleEn, titleAr, shortEn, shortAr, descriptionEn, descriptionAr, isActive } -> the new document
  create: ({ file, ...fields }) => {
    const form = new FormData();
    form.set("file", file);
    form.set("data", JSON.stringify(fields));
    return apiFetch("/api/v1/website/documents", { method: "POST", body: form });
  },
  // Any of the texts, isActive, cover (a picture's address, "" for none)
  update: ({ id, ...payload }) => apiFetch(`/api/v1/website/documents/${id}`, { method: "PATCH", body: payload }),
  replaceFile: ({ id, file }) => {
    const form = new FormData();
    form.set("file", file);
    return apiFetch(`/api/v1/website/documents/${id}/file`, { method: "POST", body: form });
  },
  order: (ids) => apiFetch("/api/v1/website/documents/order", { method: "PUT", body: { ids } }),
  remove: (id) => apiFetch(`/api/v1/website/documents/${id}`, { method: "DELETE" }),
  // Who downloaded: search (name, email, phone), document (id), page, pageSize
  downloads: (query = {}) => apiFetch("/api/v1/website/documents/downloads", { query }),
  // One download and the same person's other downloads
  download: (id) => apiFetch(`/api/v1/website/documents/downloads/${id}`),
  exportDownloads: (query = {}) =>
    apiDownload("/api/v1/website/documents/downloads", {
      query: { ...query, format: "csv", page: undefined, pageSize: undefined },
      filename: `document-downloads-${new Date().toISOString().slice(0, 10)}.csv`,
    }),
};
