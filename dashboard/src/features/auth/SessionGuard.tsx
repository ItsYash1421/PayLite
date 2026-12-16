"use client";

import { useEffect } from "react";
import { UNAUTHENTICATED_EVENT } from "@/lib/api-client";
import { useLogout } from "./hooks";

export function SessionGuard() {
  const logout = useLogout();
  const { mutate, isPending } = logout;

  useEffect(() => {
    const onUnauthenticated = () => {
      if (!isPending) {
        mutate();
      }
    };
    window.addEventListener(UNAUTHENTICATED_EVENT, onUnauthenticated);
    return () => window.removeEventListener(UNAUTHENTICATED_EVENT, onUnauthenticated);
  }, [mutate, isPending]);

  return null;
}
