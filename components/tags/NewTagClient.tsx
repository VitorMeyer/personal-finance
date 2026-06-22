"use client";

import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import type { CreateTagInput } from "@/lib/validations/tag";
import { TagForm } from "./TagForm";

export function NewTagClient() {
  const router = useRouter();

  const handleSubmit = async (data: CreateTagInput) => {
    const response = await apiFetch("/api/tags", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error ?? "Erro ao criar tag");
    }

    router.push("/settings/tags");
    router.refresh();
  };

  return (
    <TagForm
      onSubmit={handleSubmit}
      onCancel={() => router.back()}
    />
  );
}
