"use client";

import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import type { Tag } from "@/types/finance";
import type { CreateTagInput } from "@/lib/validations/tag";
import { TagForm } from "./TagForm";

type EditTagClientProps = {
  tag: Tag;
};

export function EditTagClient({ tag }: EditTagClientProps) {
  const router = useRouter();

  const handleSubmit = async (data: CreateTagInput) => {
    const response = await apiFetch(`/api/tags/${tag.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error ?? "Erro ao atualizar tag");
    }

    router.push("/settings/tags");
    router.refresh();
  };

  return (
    <TagForm
      tag={tag}
      onSubmit={handleSubmit}
      onCancel={() => router.back()}
    />
  );
}
