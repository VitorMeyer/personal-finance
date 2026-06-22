"use client";

import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import type { Transaction, Account, Category, Tag } from "@/types/finance";
import type { CreateTransactionInput } from "@/lib/validations/transaction";
import { TransactionForm } from "./TransactionForm";

type EditTransactionClientProps = {
  transaction: Transaction;
  accounts: Account[];
  categories: Category[];
  tags: Tag[];
};

export function EditTransactionClient({
  transaction,
  accounts,
  categories,
  tags,
}: EditTransactionClientProps) {
  const router = useRouter();

  const handleSubmit = async (data: CreateTransactionInput) => {
    const response = await apiFetch(`/api/transactions/${transaction.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error ?? "Erro ao atualizar transação");
    }

    router.push("/transactions");
    router.refresh();
  };

  return (
    <TransactionForm
      transaction={transaction}
      accounts={accounts}
      categories={categories}
      tags={tags}
      onSubmit={handleSubmit}
      onCancel={() => router.back()}
    />
  );
}
