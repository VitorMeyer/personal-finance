"use client";

import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import type { Account } from "@/types/finance";
import type { CreateAccountInput } from "@/lib/validations/account";
import { AccountForm } from "./AccountForm";

type EditAccountClientProps = {
  account: Account;
};

export function EditAccountClient({ account }: EditAccountClientProps) {
  const router = useRouter();

  const handleSubmit = async (data: CreateAccountInput) => {
    const response = await apiFetch(`/api/accounts/${account.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error ?? "Erro ao atualizar conta");
    }

    router.push("/settings/accounts");
    router.refresh();
  };

  return (
    <AccountForm
      account={account}
      onSubmit={handleSubmit}
      onCancel={() => router.back()}
    />
  );
}
