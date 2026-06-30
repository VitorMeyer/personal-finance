"use client";

import { useState } from "react";
import type { Tag } from "@/types/finance";
import type { CreateTagInput } from "@/lib/validations/tag";
import { TEXT_LIMITS } from "@/lib/validations/limits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type TagFormProps = {
  tag?: Tag;
  onSubmit: (data: CreateTagInput) => Promise<void>;
  onCancel: () => void;
};

export function TagForm({ tag, onSubmit, onCancel }: TagFormProps) {
  const [name, setName] = useState(tag?.name ?? "");
  const [color, setColor] = useState(tag?.color ?? "#aaaaaa");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await onSubmit({
        name: name.trim(),
        color,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar tag");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive" role="alert">
          {error}
        </div>
      ) : null}

      <div className="space-y-2">
        <label className="text-sm font-medium" htmlFor="name">Nome</label>
        <Input
          id="name"
          type="text"
          value={name}
          maxLength={TEXT_LIMITS.TAG_NAME_MAX_LENGTH}
          onChange={(e) => setName(e.target.value)}
          required
          placeholder="Nome da tag"
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium" htmlFor="color">Cor</label>
        <div className="flex items-center gap-3">
          <Input
          id="color"
          type="color"
          className="h-10 w-16 p-1"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          />
          <span className="text-sm text-muted-foreground tabular-nums">{color}</span>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" onClick={onCancel} variant="outline">
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Salvando..." : tag ? "Atualizar" : "Criar tag"}
        </Button>
      </div>
    </form>
  );
}
