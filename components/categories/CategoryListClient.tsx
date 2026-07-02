"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowDownCircle, ArrowRightLeft, ArrowUpCircle, Pencil, Plus } from "lucide-react";
import { useFinancialContext } from "@/components/financial-context-provider";
import type { Category, CategoryKind, FinanceContext } from "@/types/finance";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type CategoryListClientProps = {
  initialCategories: Category[];
};

const kindLabels: Record<CategoryKind, string> = {
  income: "Entrada",
  expense: "Saída",
  transfer: "Transferência",
};

const kindContent: Record<CategoryKind, { title: string; description: string }> = {
  income: {
    title: "Entradas",
    description: "Categorias para receitas, faturamento, salário e reembolsos.",
  },
  expense: {
    title: "Saídas",
    description: "Categorias para gastos, custos, compras e despesas recorrentes.",
  },
  transfer: {
    title: "Transferências",
    description: "Categorias para movimentações entre contas.",
  },
};

const contextContent: Record<FinanceContext, { title: string; description: string }> = {
  business: {
    title: "Empresa",
    description: "Categorias usadas para lançamentos empresariais.",
  },
  personal: {
    title: "Conta pessoal",
    description: "Categorias usadas para seus lançamentos pessoais.",
  },
};

const kindIcons = {
  income: ArrowUpCircle,
  expense: ArrowDownCircle,
  transfer: ArrowRightLeft,
} satisfies Record<CategoryKind, typeof ArrowUpCircle>;
const INITIAL_VISIBLE_COUNT = 12;

const getContextCategories = (categories: readonly Category[], context: FinanceContext) =>
  categories.filter((category) => !category.context || category.context === context);

const countByKind = (categories: readonly Category[], kind: CategoryKind) =>
  categories.filter((category) => category.kind === kind).length;

export function CategoryListClient({ initialCategories }: CategoryListClientProps) {
  const { context } = useFinancialContext();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Categorias · {context === "business" ? "Empresa" : "Pessoal"}</h1>
        <p className="text-sm text-muted-foreground">Organize categorias de receitas, despesas e transferências.</p>
      </div>

      <CategoryContextView categories={initialCategories} context={context} />
    </div>
  );
}

function CategoryContextView({ categories, context }: { categories: Category[]; context: FinanceContext }) {
  const contextCategories = getContextCategories(categories, context);
  const content = contextContent[context];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>{content.title}</CardTitle>
            <CardDescription>{content.description}</CardDescription>
          </div>
          <Button asChild className="w-full sm:w-auto">
            <Link href="/settings/categories/new">
              <Plus className="size-4" aria-hidden="true" />
              Nova categoria
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-4">
          <SummaryItem label="Categorias" value={String(contextCategories.length)} />
          <SummaryItem label="Entradas" value={String(countByKind(contextCategories, "income"))} tone="positive" />
          <SummaryItem label="Saídas" value={String(countByKind(contextCategories, "expense"))} tone="negative" />
          <SummaryItem label="Transferências" value={String(countByKind(contextCategories, "transfer"))} />
        </CardContent>
      </Card>

      {(["income", "expense", "transfer"] as CategoryKind[]).map((kind) => (
        <CategorySection
          key={kind}
          categories={contextCategories.filter((category) => category.kind === kind)}
          kind={kind}
          allCategories={categories}
        />
      ))}
    </div>
  );
}

function SummaryItem({ label, value, tone = "default" }: { label: string; value: string; tone?: "default" | "positive" | "negative" }) {
  const toneClass = tone === "positive" ? "text-primary" : tone === "negative" ? "text-destructive" : "text-foreground";

  return (
    <div className="rounded-lg border bg-muted/30 p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={`mt-2 text-xl font-semibold tabular-nums ${toneClass}`}>{value}</p>
    </div>
  );
}

function CategorySection({
  categories,
  kind,
  allCategories,
}: {
  categories: Category[];
  kind: CategoryKind;
  allCategories: Category[];
}) {
  const content = kindContent[kind];
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT);
  const visibleCategories = categories.slice(0, visibleCount);
  const hasMore = visibleCount < categories.length;

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold">{content.title}</h2>
        <p className="text-sm text-muted-foreground">{content.description}</p>
      </div>
      {categories.length ? (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleCategories.map((category) => (
              <CategoryCard key={category.id} category={category} allCategories={allCategories} />
            ))}
          </div>
          {hasMore ? (
            <div className="flex justify-center">
              <Button variant="outline" onClick={() => setVisibleCount((current) => current + INITIAL_VISIBLE_COUNT)}>
                Carregar mais
              </Button>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          Nenhuma categoria em {content.title.toLowerCase()}.
        </div>
      )}
    </section>
  );
}

function CategoryCard({ category, allCategories }: { category: Category; allCategories: Category[] }) {
  const Icon = kindIcons[category.kind];
  const parentCategory = category.parentId
    ? allCategories.find((item) => item.id === category.parentId)
    : undefined;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
              {category.icon ? <span aria-hidden="true">{category.icon}</span> : <Icon className="size-5" aria-hidden="true" />}
            </div>
            <div className="min-w-0">
              <CardTitle className="truncate text-base">{category.name}</CardTitle>
              <CardDescription className="truncate">{kindLabels[category.kind]}</CardDescription>
            </div>
          </div>
          {category.context ? (
            <Badge className="shrink-0" variant="secondary">{category.context === "business" ? "Empresa" : "Pessoal"}</Badge>
          ) : (
            <Badge className="shrink-0" variant="outline">Global</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 text-sm">
          <InfoRow label="Cor" value={category.color ?? "—"} color={category.color} />
          <InfoRow label="Categoria pai" value={parentCategory?.name ?? "—"} />
        </div>
        <Button asChild variant="outline" className="w-full">
          <Link href={`/settings/categories/${category.id}/edit`}>
            <Pencil className="size-4" aria-hidden="true" />
            Editar
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

function InfoRow({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="flex min-w-0 items-center gap-2 font-medium">
        {color && <span className="size-3 shrink-0 rounded-full border" style={{ backgroundColor: color }} aria-hidden="true" />}
        <span className="truncate">{value}</span>
      </span>
    </div>
  );
}
