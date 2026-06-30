"use client";

import { useState } from "react";
import { useFinancialContext } from "@/components/financial-context-provider";
import type { Category } from "@/types/finance";
import type { CreateCategoryInput } from "@/lib/validations/category";
import { TEXT_LIMITS } from "@/lib/validations/limits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ColorPicker } from "@/components/shared/ColorPicker";
import { IconPicker } from "@/components/shared/IconPicker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type CategoryFormProps = {
  category?: Category;
  defaultKind?: Category["kind"];
  defaultContext?: Category["context"];
  hideActions?: boolean;
  onSubmit: (data: CreateCategoryInput) => Promise<void>;
  onCancel: () => void;
};

export function CategoryForm({ category, defaultKind = "expense", defaultContext, hideActions, onSubmit, onCancel }: CategoryFormProps) {
  const { context: globalContext } = useFinancialContext();
  const [name, setName] = useState(category?.name ?? "");
  const [kind, setKind] = useState<Category["kind"]>(category?.kind ?? defaultKind);
  const [context, setContext] = useState<Category["context"]>(category?.context ?? defaultContext ?? globalContext);
  const [color, setColor] = useState(category?.color ?? "#aaaaaa");
  const [icon, setIcon] = useState(category?.icon ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await onSubmit({
        name: name.trim(),
        kind,
        context,
        color,
        icon: icon || undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar categoria");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form id={hideActions ? "budget-category-form" : undefined} onSubmit={handleSubmit} className="space-y-4 pt-4">
      {error && <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive" role="alert">{error}</div>}

      <div className="space-y-2">
        <label className="text-sm font-medium" htmlFor="name">Nome</label>
        <Input
          id="name"
          type="text"
          value={name}
          maxLength={TEXT_LIMITS.CATEGORY_NAME_MAX_LENGTH}
          onChange={(e) => setName(e.target.value)}
          required
          placeholder="Nome da categoria"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="kind">Tipo</label>
          <Select value={kind} onValueChange={(value) => setKind(value as Category["kind"])}>
            <SelectTrigger id="kind" className="h-9 w-full"><SelectValue placeholder="Tipo" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="expense">Saída</SelectItem>
              <SelectItem value="income">Entrada</SelectItem>
              <SelectItem value="transfer">Transferência</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="context">Contexto</label>
          <Select value={context} onValueChange={(value) => setContext(value as Category["context"])}>
            <SelectTrigger id="context" className="h-9 w-full"><SelectValue placeholder="Contexto" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="personal">Pessoal</SelectItem>
              <SelectItem value="business">Empresa</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Ícone</label>
          <IconPicker value={icon} onChange={setIcon} />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Cor</label>
          <ColorPicker value={color} onChange={setColor} />
        </div>
      </div>

      {!hideActions && (
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" onClick={onCancel} variant="outline">
            Cancelar
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Salvando..." : category ? "Atualizar" : "Criar categoria"}
          </Button>
        </div>
      )}
    </form>
  );
}
