"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { apiFetch } from "@/lib/api-client";
import type { Category, FinanceContext, TransactionType } from "@/types/finance";
import type { CreateCategoryInput } from "@/lib/validations/category";
import { CategoryForm } from "@/components/categories/CategoryForm";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

type InlineCategorySelectProps = {
  categories: Category[];
  context: FinanceContext;
  kind: TransactionType;
  value?: string;
  selectId?: string;
  placeholder?: string;
  selectClassName?: string;
  createButtonLabel?: string;
  onChange: (category?: Category) => void;
  onCategoryCreated: (category: Category) => void;
};

const isCategoryAvailable = (category: Category, context: FinanceContext, kind: TransactionType) =>
  (!category.context || category.context === context) && category.kind === kind;

export function InlineCategorySelect({
  categories,
  context,
  kind,
  value,
  selectId,
  placeholder = "Categoria",
  selectClassName,
  createButtonLabel = "Nova",
  onChange,
  onCategoryCreated,
}: InlineCategorySelectProps) {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const filteredCategories = categories.filter((category) => isCategoryAvailable(category, context, kind));

  const handleCreateCategory = async (data: CreateCategoryInput) => {
    const response = await apiFetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, kind, context }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error ?? "Erro ao criar categoria");
    }

    const category = (await response.json()) as Category;
    onCategoryCreated(category);
    onChange(category);
    setIsCreateOpen(false);
  };

  return (
    <>
      <div className="flex gap-2">
        <Select
          value={value || "none"}
          onValueChange={(nextValue) => {
            onChange(nextValue === "none" ? undefined : categories.find((category) => category.id === nextValue));
          }}
        >
          <SelectTrigger id={selectId} className={selectClassName}>
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Sem categoria</SelectItem>
            {filteredCategories.map((category) => (
              <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="button" variant="outline" onClick={() => setIsCreateOpen(true)}>
          <Plus className="size-4" aria-hidden="true" />
          {createButtonLabel}
        </Button>
      </div>

      <Sheet open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Nova categoria</SheetTitle>
            <SheetDescription>
              Crie uma finalidade para {kind === "income" ? "entradas" : "saídas"} em {context === "business" ? "Empresa" : "Pessoal"}.
            </SheetDescription>
          </SheetHeader>
          <div className="px-4">
            <CategoryForm
              defaultContext={context}
              defaultKind={kind}
              onCancel={() => setIsCreateOpen(false)}
              onSubmit={handleCreateCategory}
            />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
