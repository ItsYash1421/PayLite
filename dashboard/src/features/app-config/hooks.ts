"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useIdempotentMutation } from "@/lib/use-idempotent-mutation";
import { appConfigApi } from "./api";
import type {
  Banner,
  BannerImage,
  BannerInput,
  BannerPlacement,
  BannerSlot,
  BannerSlotInput,
  FeatureFlag,
  FeatureFlagKey,
} from "./types";

export const appConfigKeys = {
  flags: ["admin", "flags"] as const,
  banners: ["admin", "banners"] as const,
  images: ["admin", "banner-images"] as const,
  slots: ["admin", "banner-slots"] as const,
};

export function useFlags() {
  return useQuery({ queryKey: appConfigKeys.flags, queryFn: ({ signal }) => appConfigApi.flags(signal) });
}

export function useSetFlag() {
  const queryClient = useQueryClient();
  return useIdempotentMutation(
    ({ key, enabled }: { key: FeatureFlagKey; enabled: boolean }, idempotencyKey: string) =>
      appConfigApi.setFlag(key, enabled, idempotencyKey),
    {
      onSuccess: (flag) =>
        queryClient.setQueryData<FeatureFlag[]>(appConfigKeys.flags, (current) =>
          current?.map((item) => (item.key === flag.key ? flag : item)),
        ),
    },
  );
}

export function useBanners() {
  return useQuery({ queryKey: appConfigKeys.banners, queryFn: ({ signal }) => appConfigApi.banners(signal) });
}

export function useSaveBanner(bannerId: string | undefined) {
  const queryClient = useQueryClient();
  return useIdempotentMutation(
    (input: BannerInput, idempotencyKey: string): Promise<Banner> =>
      bannerId
        ? appConfigApi.updateBanner(bannerId, input, idempotencyKey)
        : appConfigApi.createBanner(input, idempotencyKey),
    { onSuccess: () => queryClient.invalidateQueries({ queryKey: appConfigKeys.banners }) },
  );
}

export function useDeleteBanner() {
  const queryClient = useQueryClient();
  return useIdempotentMutation(
    (bannerId: string, idempotencyKey: string) => appConfigApi.deleteBanner(bannerId, idempotencyKey),
    { onSuccess: () => queryClient.invalidateQueries({ queryKey: appConfigKeys.banners }) },
  );
}

export function useBannerImages() {
  return useQuery({ queryKey: appConfigKeys.images, queryFn: ({ signal }) => appConfigApi.images(signal) });
}

export function useUploadBannerImage() {
  const queryClient = useQueryClient();
  return useIdempotentMutation(
    ({ name, file }: { name: string; file: File }, idempotencyKey: string): Promise<BannerImage> =>
      appConfigApi.uploadImage(name, file, idempotencyKey),
    { onSuccess: () => queryClient.invalidateQueries({ queryKey: appConfigKeys.images }) },
  );
}

export function useBannerSlots() {
  return useQuery({ queryKey: appConfigKeys.slots, queryFn: ({ signal }) => appConfigApi.slots(signal) });
}

export function useSetBannerSlot() {
  const queryClient = useQueryClient();
  return useIdempotentMutation(
    ({ placement, input }: { placement: BannerPlacement; input: BannerSlotInput }, idempotencyKey: string) =>
      appConfigApi.setSlot(placement, input, idempotencyKey),
    {
      onSuccess: (slot) =>
        queryClient.setQueryData<BannerSlot[]>(appConfigKeys.slots, (current) =>
          current?.map((item) => (item.placement === slot.placement ? slot : item)),
        ),
    },
  );
}
