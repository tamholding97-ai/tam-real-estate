"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { articlesService } from "@/services/articles.service";

export function useArticles() {
  const locale = useLocale();
  return useQuery({ queryKey: ["articles", locale], queryFn: articlesService.list });
}

export function useArticle(id) {
  const locale = useLocale();
  return useQuery({ queryKey: ["articles", "one", id, locale], queryFn: () => articlesService.get(id), enabled: Boolean(id) });
}

function useArticleChange(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: ["articles"] }) });
}

export const useCreateArticle = () => useArticleChange(articlesService.create);
export const useUpdateArticle = () => useArticleChange(articlesService.update);
export const useDeleteArticle = () => useArticleChange(articlesService.remove);
