"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency } from "@/components/dashboard/formatters";
import { InlineCategorySelect } from "@/components/shared/InlineCategorySelect";
import { TagPicker } from "@/components/shared/TagPicker";
import { getImportInstallmentLabel } from "@/lib/import/sources";
import type { Category, FinanceContext, Tag } from "@/types/finance";
import type { EnrichedRow } from "@/types/import";

type PreviewStepProps = {
  rows: EnrichedRow[];
  context: FinanceContext;
  categories: Category[];
  defaultAccountName?: string;
  tags: Tag[];
  onRowUpdate: (index: number, updates: Partial<EnrichedRow>) => void;
  onCategoryCreated: (category: Category) => void;
  onTagCreated: (tag: Tag) => void;
  onConfirm: () => void;
  onBack: () => void;
  isLoading: boolean;
};

const getPeriodLabel = (rows: EnrichedRow[]) => {
  const dates = rows.map((row) => row.date).sort();
  return dates.length ? `${dates[0]} até ${dates[dates.length - 1]}` : "—";
};

export function PreviewStep({
  rows,
  context,
  categories,
  defaultAccountName,
  tags,
  onRowUpdate,
  onCategoryCreated,
  onTagCreated,
  onConfirm,
  onBack,
  isLoading,
}: PreviewStepProps) {
  const duplicateCount = rows.filter((row) => row.isDuplicate).length;
  const validCount = rows.length - duplicateCount;
  const incomeTotal = rows.filter((row) => row.type === "income").reduce((total, row) => total + row.amount, 0);
  const expenseTotal = rows.filter((row) => row.type === "expense").reduce((total, row) => total + row.amount, 0);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Resumo da importação</CardTitle>
          <CardDescription>Confira o período, totais e possíveis duplicidades antes de confirmar.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-5">
          <SummaryItem label="Transações" value={String(rows.length)} />
          <SummaryItem label="Período" value={getPeriodLabel(rows)} />
          <SummaryItem label="Entradas" value={formatCurrency(incomeTotal)} tone="positive" />
          <SummaryItem label="Saídas" value={formatCurrency(expenseTotal)} tone="negative" />
          <SummaryItem label="Duplicadas" value={String(duplicateCount)} tone={duplicateCount ? "negative" : "default"} />
          {defaultAccountName && <p className="text-sm text-muted-foreground md:col-span-5">Conta padrão: <strong>{defaultAccountName}</strong></p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Preview das transações</CardTitle>
          <CardDescription>Edite categoria, tags e observações antes de salvar. Mostrando até 50 linhas.</CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="w-full rounded-md border">
            <Table className="min-w-[1120px]">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-28">Data</TableHead>
                  <TableHead className="min-w-56">Descrição</TableHead>
                  <TableHead className="w-24">Status</TableHead>
                  <TableHead className="w-28 text-right">Valor</TableHead>
                  <TableHead className="w-44">Categoria</TableHead>
                  <TableHead className="min-w-56">Tags</TableHead>
                  <TableHead className="min-w-64">Observação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.slice(0, 50).map((row, index) => (
                  <TableRow key={`${row.date}-${row.description}-${index}`} className={row.isDuplicate ? "bg-destructive/5" : undefined}>
                    <TableCell className="tabular-nums text-muted-foreground">{row.date}</TableCell>
                    <TableCell>
                      <div className="max-w-64 space-y-1">
                        <p className="truncate font-medium">{row.description}</p>
                        {row.installment && <Badge variant="secondary">◫ {getImportInstallmentLabel(row)}</Badge>}
                        {row.duplicateReason && <p className="text-xs text-destructive">{row.duplicateReason}</p>}
                      </div>
                    </TableCell>
                    <TableCell>
                      {row.isDuplicate ? <Badge variant="destructive">Duplicada</Badge> : <Badge variant="secondary">Nova</Badge>}
                    </TableCell>
                    <TableCell className={`w-28 text-right font-medium tabular-nums ${row.type === "income" ? "text-primary" : "text-destructive"}`}>
                      {row.type === "income" ? "+" : "-"} {formatCurrency(row.amount)}
                    </TableCell>
                    <TableCell>
                      <InlineCategorySelect
                        categories={categories}
                        context={context}
                        kind={row.type}
                        value={row.categoryId}
                        selectClassName="w-40"
                        createButtonLabel="Nova"
                        onCategoryCreated={onCategoryCreated}
                        onChange={(category) => onRowUpdate(index, {
                          categoryId: category?.id,
                          categoryName: category?.name,
                        })}
                      />
                    </TableCell>
                    <TableCell>
                      <TagPicker
                        tags={tags}
                        selectedTagIds={row.tagIds ?? []}
                        triggerClassName="min-h-7 w-56 justify-start overflow-hidden"
                        onChange={(tagIds) => onRowUpdate(index, { tagIds })}
                        onTagCreated={onTagCreated}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        className="w-64"
                        value={row.notes ?? ""}
                        placeholder="Observação"
                        onChange={(event) => onRowUpdate(index, { notes: event.target.value })}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
          {rows.length > 50 && <p className="mt-3 text-sm text-muted-foreground">Mostrando primeiras 50 linhas de {rows.length}</p>}
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onBack}>Voltar</Button>
        <Button type="button" onClick={onConfirm} disabled={isLoading || validCount === 0}>
          {isLoading ? "Importando..." : `Confirmar ${validCount} transações`}
        </Button>
      </div>
    </div>
  );
}

function SummaryItem({ label, value, tone = "default" }: { label: string; value: string; tone?: "default" | "positive" | "negative" }) {
  const valueClass = tone === "positive" ? "text-primary" : tone === "negative" ? "text-destructive" : "text-foreground";

  return (
    <div className="rounded-lg border bg-muted/30 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`mt-1 text-sm font-semibold tabular-nums ${valueClass}`}>{value}</p>
    </div>
  );
}
