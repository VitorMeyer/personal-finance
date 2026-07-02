"use client";

import { useState } from "react";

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
import type { EnrichedRow, StatementMetadata } from "@/types/import";

type PreviewStepProps = {
  rows: EnrichedRow[];
  context: FinanceContext;
  categories: Category[];
  defaultAccountName?: string;
  tags: Tag[];
  statementMetadata?: StatementMetadata;
  currentAccountBalanceCents?: number;
  balanceDifferenceCents?: number;
  updateAccountBalance: boolean;
  onUpdateAccountBalanceChange: (checked: boolean) => void;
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
  statementMetadata,
  currentAccountBalanceCents,
  balanceDifferenceCents,
  updateAccountBalance,
  onUpdateAccountBalanceChange,
  onRowUpdate,
  onCategoryCreated,
  onTagCreated,
  onConfirm,
  onBack,
  isLoading,
}: PreviewStepProps) {
  const [largeImportReviewed, setLargeImportReviewed] = useState(false);
  const duplicateCount = rows.filter((row) => row.isDuplicate).length;
  const validCount = rows.length - duplicateCount;
  const incomeTotal = rows.filter((row) => row.type === "income").reduce((total, row) => total + row.amount, 0);
  const expenseTotal = rows.filter((row) => row.type === "expense").reduce((total, row) => total + row.amount, 0);
  const invoiceSummary = getInvoiceSummary(rows);
  const isLargeImport = rows.length > 50;
  const canConfirm = validCount > 0 && (!isLargeImport || largeImportReviewed);
  const canUpdateBalance = statementMetadata?.balanceUpdateEligibility === "current";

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

      {invoiceSummary && (
        <Card>
          <CardHeader>
            <CardTitle>Resumo da fatura</CardTitle>
            <CardDescription>
              Pagamentos da fatura aparecem apenas como referência e não criam receita no dashboard.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-5">
            <SummaryItem label="Compras" value={`${invoiceSummary.purchaseCount} · ${formatCurrency(invoiceSummary.purchaseTotal)}`} />
            <SummaryItem label="Parcelas" value={`${invoiceSummary.installmentCount} · ${formatCurrency(invoiceSummary.installmentTotal)}`} />
            <SummaryItem label="Pagamentos" value={`${invoiceSummary.paymentCount} · ${formatCurrency(invoiceSummary.paymentTotal)}`} tone="positive" />
            <SummaryItem label="Créditos/estornos" value={`${invoiceSummary.refundCount} · ${formatCurrency(invoiceSummary.refundTotal)}`} tone="positive" />
            <SummaryItem label="Taxas" value={`${invoiceSummary.feeCount} · ${formatCurrency(invoiceSummary.feeTotal)}`} tone="negative" />
            {invoiceSummary.paymentCount > 0 && (
              <p className="text-sm text-muted-foreground md:col-span-5">
                Linhas de pagamento recebido serão tratadas separadamente; elas não entram como renda.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {statementMetadata && (
        <Card className={canUpdateBalance ? "border-primary/30" : "border-amber-500/40"}>
          <CardHeader>
            <CardTitle>Atualização de saldo da conta</CardTitle>
            <CardDescription>
              Apenas o extrato atual pode sobrescrever o saldo real da conta. Movimentações válidas ainda podem ser importadas.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-5">
              <SummaryItem label="Período do extrato" value={`${statementMetadata.periodStart} até ${statementMetadata.periodEnd}`} />
              <SummaryItem label="Conta" value={statementMetadata.accountName ?? defaultAccountName ?? "—"} />
              <SummaryItem
                label="Saldo atual"
                value={formatOptionalCurrency(currentAccountBalanceCents)}
              />
              <SummaryItem label="Saldo final PDF" value={formatCurrency(statementMetadata.closingBalanceCents)} />
              <SummaryItem
                label="Diferença"
                value={formatOptionalCurrency(balanceDifferenceCents)}
                tone={getMoneyTone(balanceDifferenceCents)}
              />
            </div>

            <div className="rounded-lg border bg-muted/30 p-3">
              <p className="text-sm font-medium text-foreground">Status: {getBalanceStatusLabel(statementMetadata.balanceUpdateEligibility)}</p>
              {(statementMetadata.warningReason || statementMetadata.blockReason) && (
                <p className="mt-1 text-sm text-muted-foreground">
                  {statementMetadata.blockReason ?? statementMetadata.warningReason}
                </p>
              )}
            </div>

            <label className={`flex items-start gap-3 rounded-lg border p-3 text-sm ${canUpdateBalance ? "bg-primary/5" : "bg-muted/20 text-muted-foreground"}`}>
              <input
                className="mt-1 size-4 accent-primary disabled:opacity-50"
                type="checkbox"
                checked={updateAccountBalance && canUpdateBalance}
                disabled={!canUpdateBalance}
                onChange={(event) => onUpdateAccountBalanceChange(event.target.checked)}
              />
              <span>
                <span className="block font-medium text-foreground">Atualizar saldo da conta com o saldo final do extrato</span>
                <span className="mt-1 block">
                  {canUpdateBalance
                    ? "Esta opção será enviada na confirmação. A senha do PDF não é armazenada."
                    : "Saldo bloqueado para este extrato; somente as movimentações serão importadas."}
                </span>
              </span>
            </label>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Preview das transações</CardTitle>
          <CardDescription>Edite categoria, tags e observações antes de salvar. Mostrando até 50 linhas.</CardDescription>
        </CardHeader>
        <CardContent>
          <MobilePreviewRows
            categories={categories}
            context={context}
            rows={rows.slice(0, 50)}
            tags={tags}
            onCategoryCreated={onCategoryCreated}
            onRowUpdate={onRowUpdate}
            onTagCreated={onTagCreated}
          />
          <ScrollArea className="hidden w-full rounded-md border md:block">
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
          {isLargeImport && (
            <div className="mt-3 space-y-3 rounded-md border bg-muted/30 p-3">
              <p className="text-sm text-muted-foreground">
                Mostrando primeiras 50 linhas de {rows.length}. Revise totais e arquivo original antes de confirmar.
              </p>
              <label className="flex items-start gap-2 text-sm text-foreground">
                <input
                  className="mt-1 size-4 accent-primary"
                  type="checkbox"
                  checked={largeImportReviewed}
                  onChange={(event) => setLargeImportReviewed(event.target.checked)}
                />
                Confirmo que revisei a amostra, os totais e o arquivo completo desta importação grande.
              </label>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-2 sm:flex sm:justify-end">
        <Button type="button" variant="outline" onClick={onBack}>Voltar</Button>
        <Button type="button" onClick={onConfirm} disabled={isLoading || !canConfirm}>
          {isLoading ? "Importando..." : `Confirmar ${validCount} transações`}
        </Button>
      </div>
    </div>
  );
}

function MobilePreviewRows({
  categories,
  context,
  rows,
  tags,
  onCategoryCreated,
  onRowUpdate,
  onTagCreated,
}: {
  categories: Category[];
  context: FinanceContext;
  rows: EnrichedRow[];
  tags: Tag[];
  onCategoryCreated: (category: Category) => void;
  onRowUpdate: (index: number, updates: Partial<EnrichedRow>) => void;
  onTagCreated: (tag: Tag) => void;
}) {
  return (
    <div className="space-y-3 md:hidden">
      {rows.map((row, index) => (
        <MobilePreviewCard
          key={`${row.date}-${row.description}-${index}`}
          categories={categories}
          context={context}
          index={index}
          row={row}
          tags={tags}
          onCategoryCreated={onCategoryCreated}
          onRowUpdate={onRowUpdate}
          onTagCreated={onTagCreated}
        />
      ))}
    </div>
  );
}

function MobilePreviewCard({
  categories,
  context,
  index,
  row,
  tags,
  onCategoryCreated,
  onRowUpdate,
  onTagCreated,
}: {
  categories: Category[];
  context: FinanceContext;
  index: number;
  row: EnrichedRow;
  tags: Tag[];
  onCategoryCreated: (category: Category) => void;
  onRowUpdate: (index: number, updates: Partial<EnrichedRow>) => void;
  onTagCreated: (tag: Tag) => void;
}) {
  const isIncome = row.type === "income";

  return (
    <Card className={row.isDuplicate ? "bg-destructive/5" : undefined} size="sm">
      <CardContent className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-xs tabular-nums text-muted-foreground">{row.date}</p>
            <h3 className="line-clamp-2 text-sm font-semibold text-foreground">{row.description}</h3>
            <div className="flex flex-wrap gap-2">
              {row.isDuplicate ? <Badge variant="destructive">Duplicada</Badge> : <Badge variant="secondary">Nova</Badge>}
              {row.installment && <Badge variant="secondary">◫ {getImportInstallmentLabel(row)}</Badge>}
            </div>
          </div>
          <p className={`shrink-0 text-right text-sm font-semibold tabular-nums ${isIncome ? "text-primary" : "text-destructive"}`}>
            {isIncome ? "+" : "-"} {formatCurrency(row.amount)}
          </p>
        </div>

        {row.duplicateReason ? <p className="text-xs text-destructive">{row.duplicateReason}</p> : null}

        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Categoria</label>
            <InlineCategorySelect
              categories={categories}
              context={context}
              kind={row.type}
              value={row.categoryId}
              selectClassName="w-full"
              createButtonLabel="Nova"
              onCategoryCreated={onCategoryCreated}
              onChange={(category) => onRowUpdate(index, {
                categoryId: category?.id,
                categoryName: category?.name,
              })}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Tags</label>
            <TagPicker
              tags={tags}
              selectedTagIds={row.tagIds ?? []}
              triggerClassName="min-h-11 w-full justify-start overflow-hidden"
              onChange={(tagIds) => onRowUpdate(index, { tagIds })}
              onTagCreated={onTagCreated}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground" htmlFor={`mobile-import-notes-${index}`}>Observação</label>
            <Input
              id={`mobile-import-notes-${index}`}
              value={row.notes ?? ""}
              placeholder="Observação"
              onChange={(event) => onRowUpdate(index, { notes: event.target.value })}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function getInvoiceSummary(rows: EnrichedRow[]) {
  const invoiceRows = rows.filter((row) => row.invoiceMeta || row.rowKind?.startsWith("invoice_"));
  if (!invoiceRows.length) return null;

  return {
    purchaseCount: countByKinds(invoiceRows, ["invoice_purchase"]),
    purchaseTotal: sumByKinds(invoiceRows, ["invoice_purchase"]),
    installmentCount: countByKinds(invoiceRows, ["invoice_installment"]),
    installmentTotal: sumByKinds(invoiceRows, ["invoice_installment"]),
    paymentCount: countByKinds(invoiceRows, ["invoice_payment"]),
    paymentTotal: sumByKinds(invoiceRows, ["invoice_payment"]),
    refundCount: countByKinds(invoiceRows, ["invoice_refund"]),
    refundTotal: sumByKinds(invoiceRows, ["invoice_refund"]),
    feeCount: countByKinds(invoiceRows, ["invoice_fee"]),
    feeTotal: sumByKinds(invoiceRows, ["invoice_fee"]),
  };
}

function countByKinds(rows: EnrichedRow[], kinds: string[]) {
  return rows.filter((row) => row.rowKind && kinds.includes(row.rowKind)).length;
}

function sumByKinds(rows: EnrichedRow[], kinds: string[]) {
  return rows
    .filter((row) => row.rowKind && kinds.includes(row.rowKind))
    .reduce((total, row) => total + row.amount, 0);
}

function formatOptionalCurrency(value?: number) {
  return value === undefined ? "—" : formatCurrency(value);
}

function getMoneyTone(value?: number): "default" | "positive" | "negative" {
  if (!value) return "default";
  return value > 0 ? "positive" : "negative";
}

function getBalanceStatusLabel(status: StatementMetadata["balanceUpdateEligibility"]) {
  const labels = {
    current: "extrato atual — saldo pode ser atualizado",
    older: "extrato antigo — saldo não será sobrescrito",
    future: "extrato futuro — saldo bloqueado",
    out_of_order: "extrato fora de ordem — saldo bloqueado",
  } satisfies Record<StatementMetadata["balanceUpdateEligibility"], string>;

  return labels[status];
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
