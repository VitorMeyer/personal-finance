"use client";

import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import type { Account, Category, Tag } from "@/types/finance";
import type { CreateTransactionInput } from "@/lib/validations/transaction";
import { TransactionForm } from "./TransactionForm";

type NewTransactionClientProps = {
  accounts: Account[];
  categories: Category[];
  tags: Tag[];
};

export function NewTransactionClient({ accounts, categories, tags }: NewTransactionClientProps) {
  const router = useRouter();

  const handleSubmit = async (data: CreateTransactionInput) => {
    const response = await apiFetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error ?? "Erro ao criar transação");
    }

    router.push("/transactions");
    router.refresh();
  };

  return (
    <TransactionForm
      accounts={accounts}
      categories={categories}
      tags={tags}
      onSubmit={handleSubmit}
      onCancel={() => router.back()}
    />
  );
}
