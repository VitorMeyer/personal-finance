"use client";

import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import type { CreateAccountInput } from "@/lib/validations/account";
import { AccountForm } from "./AccountForm";

export function NewAccountClient() {
  const router = useRouter();

  const handleSubmit = async (data: CreateAccountInput) => {
    const response = await apiFetch("/api/accounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error ?? "Erro ao criar conta");
    }

    router.push("/settings/accounts");
    router.refresh();
  };

  return (
    <AccountForm
      onSubmit={handleSubmit}
      onCancel={() => router.back()}
    />
  );
}
