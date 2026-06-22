import { NextRequest, NextResponse } from "next/server";
import { createTransaction, createImportBatch, getImportedTransactionsBySource } from "@/lib/db/data-access";
import { getDuplicateReason } from "@/lib/import/normalizer";
import { confirmRequestSchema } from "@/lib/validations/import";
import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";

export async function POST(request: NextRequest) {
  let user;
  try {
    user = await requireAuth(request);
  } catch (error) {
    if (error instanceof AuthError) return unauthorizedResponse();
    throw error;
  }

  const body = await request.json();
  const parsed = confirmRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const { rows, source, fileName } = parsed.data;
  const existingTransactions = await getImportedTransactionsBySource(user.id, source);

  const validRows = rows.filter(
    (row) => !getDuplicateReason(row, existingTransactions),
  );

  if (validRows.length === 0) {
    return NextResponse.json(
      { error: "Nenhuma transação válida para importar" },
      { status: 400 },
    );
  }

  const batchId = await createImportBatch(user.id, {
    fileName,
    source,
    rowCount: validRows.length,
  });

  let importedCount = 0;
  for (const row of validRows) {
    await createTransaction(user.id, {
      title: row.description,
      description: row.notes,
      category: row.categoryName ?? row.description,
      categoryId: row.categoryId,
      amount: row.amount,
      type: row.type,
      date: row.date,
      context: row.context,
      accountId: row.accountId,
      tagIds: row.tagIds,
      importBatchId: batchId,
      importSource: source,
      installmentJson: row.installment ? JSON.stringify(row.installment) : undefined,
    });
    importedCount++;
  }

  return NextResponse.json({
    success: true,
    imported: importedCount,
    batchId,
  });
}
