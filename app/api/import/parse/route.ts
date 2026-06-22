import { NextRequest, NextResponse } from "next/server";
import { parseCsv } from "@/lib/import/csv-parser";
import { mapNubankCsv, mapInterCsv, mapGenericCsv } from "@/lib/import/sources";
import { enrichRows } from "@/lib/import/normalizer";
import { getAllCategories, getAllTags, getImportedTransactionsBySource } from "@/lib/db/data-access";
import { parseRequestSchema } from "@/lib/validations/import";
import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";
import type { ParsedRow } from "@/types/import";

export async function POST(request: NextRequest) {
  let user;
  try {
    user = await requireAuth(request);
  } catch (error) {
    if (error instanceof AuthError) return unauthorizedResponse();
    throw error;
  }

  const body = await request.json();
  const parsed = parseRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const { source, content, columnMapping, context, defaultAccountId } = parsed.data;

  const csvRows = parseCsv(content);
  if (csvRows.length === 0) {
    return NextResponse.json(
      { error: "Nenhuma linha encontrada no arquivo" },
      { status: 400 },
    );
  }

  let parsedRows: ParsedRow[] = [];
  switch (source) {
    case "nubank-csv":
      parsedRows = mapNubankCsv(csvRows);
      break;
    case "inter-csv":
      parsedRows = mapInterCsv(csvRows);
      break;
    case "generic-csv":
      if (!columnMapping) {
        return NextResponse.json(
          { error: "Mapeamento de colunas obrigatório para CSV genérico" },
          { status: 400 },
        );
      }
      parsedRows = mapGenericCsv(csvRows, columnMapping);
      break;
  }

  if (parsedRows.length === 0) {
    return NextResponse.json(
      { error: "Nenhuma transação válida encontrada no arquivo" },
      { status: 400 },
    );
  }

  const [categories, tags, existingTransactions] = await Promise.all([
    getAllCategories(user.id),
    getAllTags(user.id),
    getImportedTransactionsBySource(user.id, source),
  ]);

  const enrichedRows = enrichRows(
    parsedRows,
    categories,
    tags,
    existingTransactions,
    context,
    defaultAccountId,
  );

  return NextResponse.json({
    rows: enrichedRows,
    total: enrichedRows.length,
  });
}
