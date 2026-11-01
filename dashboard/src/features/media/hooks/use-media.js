"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { mediaService } from "@/services/media.service";

// Where a photo is used changes on other pages, so the gallery is read again each time it's opened
export function useMedia() {
  return useQuery({ queryKey: ["media"], queryFn: mediaService.list, refetchOnMount: "always" });
}

export function useMediaItem(id) {
  return useQuery({
    queryKey: ["media", id],
    queryFn: () => mediaService.get(id),
    enabled: Boolean(id),
    refetchOnMount: "always",
  });
}

/** Upload, add a video, edit, replace or delete. A replaced photo or a video's new link changes other pages too. */
export function useMediaChange(mutationFn, { everywhere = false } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      everywhere
        ? queryClient.invalidateQueries()
        : queryClient.invalidateQueries({ queryKey: ["media"] }),
  });
}
