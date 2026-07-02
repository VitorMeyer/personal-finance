import { NextRequest, NextResponse } from "next/server.js";
import { getImportedTransactionsBySource } from "@/lib/db/data-access";
import { confirmImport, ImportOwnershipError } from "@/lib/import/confirm-service";
import { getDuplicateReason } from "@/lib/import/normalizer";
import { withDatabaseTransaction } from "@/lib/db/client";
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

  const {
    rows,
    source,
    fileName,
    documentType = "statement",
    statementMetadata,
    updateAccountBalance,
  } = parsed.data;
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

  let result;
  try {
    result = await withDatabaseTransaction(() => confirmImport({
      userId: user.id,
      documentType,
      source,
      fileName,
      rows: validRows,
      statementMetadata,
      updateAccountBalance,
    }));
  } catch (error) {
    if (error instanceof ImportOwnershipError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }

    throw error;
  }

  return NextResponse.json({
    success: true,
    imported: result.importedCount,
    importedCount: result.importedCount,
    skippedPayments: result.skippedPaymentCount ?? 0,
    documentType,
    batchId: result.batchId,
    balanceUpdated: result.balanceUpdated ?? false,
    previousBalanceCents: result.previousBalanceCents,
    closingBalanceCents: result.closingBalanceCents,
    balanceStatus: result.balanceStatus,
  });
}
