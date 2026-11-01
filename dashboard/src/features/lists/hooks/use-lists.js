"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { listsService } from "@/services/lists.service";

// The drop-down lists (Library -> Drop-down Lists): the choices the forms offer and the labels the pages show
export function useLists() {
  return useQuery({ queryKey: ["lists"], queryFn: listsService.all, staleTime: 5 * 60_000 });
}

export function useSaveList(key) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (items) => listsService.save(key, items),
    onSuccess: (items) =>
      queryClient.setQueryData(["lists"], (all) => (all ? { ...all, [key]: items } : all)),
  });
}

const pick = (item, locale) => (locale === "ar" ? item.ar || item.en : item.en || item.ar);
// "Morning (9am–12pm)" -> "Morning", for pills and short lines
const short = (label) => label.replace(/\s*[(（][^)）]*[)）]\s*$/, "");

/** (list, code, { short }) -> the choice's label in the dashboard's language (the code while the lists load) */
export function useChoiceLabel() {
  const locale = useLocale();
  const { data } = useLists();
  return (list, code, opts = {}) => {
    if (!code) return "";
    const item = data?.[list]?.find((i) => i.code === code);
    if (!item) return code;
    const label = pick(item, locale);
    return opts.short ? short(label) : label;
  };
}

/** A form's choices of a list: [[code, label]] for the ones turned on, plus any the record already has (`keep`) */
export function useChoices(list, keep = []) {
  const locale = useLocale();
  const { data } = useLists();
  const kept = [keep].flat().filter(Boolean);
  return (data?.[list] ?? [])
    .filter((i) => i.isActive || kept.includes(i.code))
    .map((i) => [i.code, pick(i, locale)]);
}
