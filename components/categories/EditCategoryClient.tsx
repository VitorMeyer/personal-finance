"use client";

import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import type { Category } from "@/types/finance";
import type { CreateCategoryInput } from "@/lib/validations/category";
import { CategoryForm } from "./CategoryForm";

type EditCategoryClientProps = {
  category: Category;
};

export function EditCategoryClient({ category }: EditCategoryClientProps) {
  const router = useRouter();

  const handleSubmit = async (data: CreateCategoryInput) => {
    const response = await apiFetch(`/api/categories/${category.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error ?? "Erro ao atualizar categoria");
    }

    router.push("/settings/categories");
    router.refresh();
  };

  return (
    <CategoryForm
      category={category}
      onSubmit={handleSubmit}
      onCancel={() => router.back()}
    />
  );
}
