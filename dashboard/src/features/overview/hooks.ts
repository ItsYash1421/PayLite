"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { overviewApi } from "./api";
import type { OverviewRange } from "./types";

export function useOverview(days: OverviewRange) {
  return useQuery({
    queryKey: ["overview", days],
    queryFn: ({ signal }) => overviewApi.overview(days, signal),
    placeholderData: keepPreviousData,
  });
}

export function useBalance() {
  return useQuery({
    queryKey: ["balance"],
    queryFn: ({ signal }) => overviewApi.balance(signal),
  });
}
