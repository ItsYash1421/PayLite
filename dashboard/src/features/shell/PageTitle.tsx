"use client";

import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { titleFor } from "./navigation";

function CurrentTitle() {
  return <>{titleFor(usePathname())}</>;
}

export function PageTitle() {
  return (
    <h1 className="truncate text-title font-semibold">
      <Suspense fallback={null}>
        <CurrentTitle />
      </Suspense>
    </h1>
  );
}
