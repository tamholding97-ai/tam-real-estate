"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { siteContentService } from "@/services/site-content.service";

export function useSection(key) {
  return useQuery({ queryKey: ["site", "section", key], queryFn: () => siteContentService.section(key) });
}

export function useSaveSection(key) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => siteContentService.saveSection(key, data),
    onSuccess: (section) => queryClient.setQueryData(["site", "section", key], section),
  });
}

export function useItems(section) {
  return useQuery({ queryKey: ["site", "items", section], queryFn: () => siteContentService.items(section) });
}

/** Add, edit, show / hide, order or delete items of a list section */
export function useItemChange(section, mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: ["site", "items", section] }) });
}
