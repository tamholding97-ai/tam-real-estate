"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { documentsService } from "@/services/documents.service";

export function useDocuments() {
  const locale = useLocale();
  return useQuery({ queryKey: ["documents", locale], queryFn: documentsService.list });
}

export function useDownloads(params, { enabled = true } = {}) {
  const locale = useLocale();
  return useQuery({ queryKey: ["documents", "downloads", locale, params], queryFn: () => documentsService.downloads(params), placeholderData: keepPreviousData, enabled });
}

function useDocumentChange(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: ["documents"] }) });
}

export const useCreateDocument = () => useDocumentChange(documentsService.create);
export const useUpdateDocument = () => useDocumentChange(documentsService.update);
export const useReplaceDocumentFile = () => useDocumentChange(documentsService.replaceFile);
export const useOrderDocuments = () => useDocumentChange(documentsService.order);
export const useDeleteDocument = () => useDocumentChange(documentsService.remove);
