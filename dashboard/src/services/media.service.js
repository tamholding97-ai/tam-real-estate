import { apiFetch } from "@/lib/api-client";

const fileForm = (file) => {
  const form = new FormData();
  form.set("file", file);
  return form;
};

export const mediaService = {
  // The Saved Gallery: photos and videos (newest first, with `used` and `uses`), then the documents as files
  list: () => apiFetch("/api/v1/website/media"),
  get: (id) => apiFetch(`/api/v1/website/media/${id}`),
  // A photo (resized to WebP) -> the new photo
  upload: (file) => apiFetch("/api/v1/website/media", { method: "POST", body: fileForm(file) }),
  // { url, altEn, altAr, poster } -> the new video link
  addVideo: (payload) => apiFetch("/api/v1/website/media/video", { method: "POST", body: payload }),
  // A photo: { altEn, altAr }; a video: { altEn, altAr, url, poster }
  update: ({ id, ...payload }) => apiFetch(`/api/v1/website/media/${id}`, { method: "PATCH", body: payload }),
  // Every place showing the photo gets the new picture
  replace: ({ id, file }) => apiFetch(`/api/v1/website/media/${id}/file`, { method: "POST", body: fileForm(file) }),
  remove: (id) => apiFetch(`/api/v1/website/media/${id}`, { method: "DELETE" }),
};
