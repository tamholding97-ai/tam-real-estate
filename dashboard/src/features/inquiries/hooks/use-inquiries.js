"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { useAuth } from "@/features/auth/auth-provider";
import { inquiriesService } from "@/services/inquiries.service";

export function useInquiries(params) {
  const locale = useLocale();
  return useQuery({ queryKey: ["inquiries", "list", locale, params], queryFn: () => inquiriesService.list(params), placeholderData: keepPreviousData });
}

export function useInquiry(id) {
  const locale = useLocale();
  return useQuery({ queryKey: ["inquiries", "one", id, locale], queryFn: () => inquiriesService.get(id), enabled: Boolean(id) });
}

/** How many are new, for the menu; refreshed every minute */
export function useInquirySummary() {
  const { can } = useAuth();
  return useQuery({ queryKey: ["inquiries", "summary"], queryFn: inquiriesService.summary, refetchInterval: 60_000, enabled: can("inquiries.view") });
}

/** The team to assign to and the listings to filter by */
export function useInquiryOptions() {
  const locale = useLocale();
  return useQuery({ queryKey: ["inquiries", "options", locale], queryFn: inquiriesService.options, staleTime: 5 * 60_000 });
}

/** A change to one request: the drawer shows the answer at once, lists and counts refresh */
function useInquiryChange(mutationFn) {
  const queryClient = useQueryClient();
  const locale = useLocale();
  return useMutation({
    mutationFn,
    onSuccess: (data) => {
      if (data?.id) queryClient.setQueryData(["inquiries", "one", data.id, locale], data);
      queryClient.invalidateQueries({ queryKey: ["inquiries"], predicate: (q) => q.queryKey[1] !== "one" && q.queryKey[1] !== "options" });
      queryClient.invalidateQueries({ queryKey: ["overview"] });
      queryClient.invalidateQueries({ queryKey: ["members"] });
    },
  });
}

export const useMarkContacted = () => useInquiryChange((id) => inquiriesService.markContacted(id));
export const useScheduleViewing = () => useInquiryChange(({ id, ...payload }) => inquiriesService.schedule(id, payload));
export const useCloseInquiry = () => useInquiryChange(({ id, ...payload }) => inquiriesService.close(id, payload));
export const useReopenInquiry = () => useInquiryChange((id) => inquiriesService.reopen(id));
export const useAssignInquiry = () => useInquiryChange(({ id, userId }) => inquiriesService.assign(id, userId));
export const useAddInquiryNote = () => useInquiryChange(({ id, body }) => inquiriesService.addNote(id, body));
export const useDeleteInquiry = () => useInquiryChange((id) => inquiriesService.remove(id));
