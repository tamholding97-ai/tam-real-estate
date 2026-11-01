"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { listingsService, propertiesService } from "@/services/properties.service";

export function useProjects() {
  const locale = useLocale();
  return useQuery({ queryKey: ["projects", locale], queryFn: propertiesService.projects });
}

export function useUnits(params) {
  const locale = useLocale();
  return useQuery({
    queryKey: ["units", locale, params],
    queryFn: () => propertiesService.units(params),
    placeholderData: keepPreviousData,
  });
}

// A unit change also changes the projects' units per status
function usePropertiesMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["units"] }),
        queryClient.invalidateQueries({ queryKey: ["projects"] }),
      ]),
  });
}

export const useUpdateProject = () => usePropertiesMutation(propertiesService.updateProject);
export const useCreateUnit = () => usePropertiesMutation(propertiesService.createUnit);
export const useUpdateUnit = () => usePropertiesMutation(propertiesService.updateUnit);
export const useDeleteUnit = () => usePropertiesMutation(propertiesService.deleteUnit);

// ---------------------------------------------------------------- website listings

export function useListings() {
  const locale = useLocale();
  return useQuery({ queryKey: ["listings", locale], queryFn: listingsService.list });
}

export function useListing(id) {
  const locale = useLocale();
  return useQuery({
    queryKey: ["listings", "one", id, locale],
    queryFn: () => listingsService.get(id),
  });
}

function useListingsMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["listings"] }),
  });
}

export const useCreateListing = () => useListingsMutation(listingsService.create);
export const useUpdateListing = () => useListingsMutation(listingsService.update);
export const useDeleteListing = () => useListingsMutation(listingsService.remove);
export const useOrderListings = () => useListingsMutation(listingsService.order);
export const useDuplicateListing = () => useListingsMutation(listingsService.duplicate);
