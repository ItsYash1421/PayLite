"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function useListParams<F extends string>(parse: (value: string | null) => F, fallback: F) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filter = parse(params.get("status"));
  const page = Math.max(0, Number.parseInt(params.get("page") ?? "0", 10) || 0);

  function navigate(nextFilter: F, nextPage: number) {
    const query = new URLSearchParams();
    if (nextFilter !== fallback) {
      query.set("status", nextFilter);
    }
    if (nextPage > 0) {
      query.set("page", String(nextPage));
    }
    const search = query.toString();
    router.push(search ? `${pathname}?${search}` : pathname, { scroll: false });
  }

  return { filter, page, navigate };
}

export function filterParser<F extends string>(options: { value: F }[], fallback: F) {
  return (value: string | null): F => options.find((option) => option.value === value)?.value ?? fallback;
}
