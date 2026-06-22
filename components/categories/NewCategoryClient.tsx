"use client";

import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import type { CreateCategoryInput } from "@/lib/validations/category";
import { CategoryForm } from "./CategoryForm";

export function NewCategoryClient() {
  const router = useRouter();

  const handleSubmit = async (data: CreateCategoryInput) => {
    const response = await apiFetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error ?? "Erro ao criar categoria");
    }

    router.push("/settings/categories");
    router.refresh();
  };

  return (
    <CategoryForm
      onSubmit={handleSubmit}
      onCancel={() => router.back()}
    />
  );
}
