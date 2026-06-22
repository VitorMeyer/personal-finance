"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { apiFetch } from "@/lib/api-client";

export function useLogout() {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const logout = useCallback(async () => {
    setIsLoggingOut(true);

    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
      setIsLoggingOut(false);
    }
  }, [router]);

  return { isLoggingOut, logout };
}
