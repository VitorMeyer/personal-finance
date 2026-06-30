import postgres from "postgres";

type Options = {
  apply: boolean;
  userEmail?: string;
  userId?: string;
  source: string;
  fileName?: string;
  badAccountId?: string;
  badAccountName?: string;
  from?: string;
  to?: string;
};

type CandidateBatch = {
  batchId: string;
  fileName: string;
  source: string;
  importedAt: string;
  transactionCount: number;
  totalAmount: number;
};

const usage = `
Usage: node --experimental-strip-types scripts/repair-bad-nubank-import.ts [options]

Dry-run is default. Use --apply to delete matched bad import data.

Required safety scope:
  --user-email <email> or --user-id <id>
  --bad-account-id <id> or --bad-account-name <name>

Recommended scope:
  --source nubank-csv
  --file-name Nubank_2026-06-28.csv
  --from 2026-05-01 --to 2026-06-30

Examples:
  node --experimental-strip-types scripts/repair-bad-nubank-import.ts \
    --user-email vitor@gmail.com \
    --source nubank-csv \
    --file-name Nubank_2026-06-28.csv \
    --bad-account-name "Conta Nubank" \
    --from 2026-05-01 --to 2026-06-30

  node --experimental-strip-types scripts/repair-bad-nubank-import.ts ... --apply
`;

const parseArgs = (argv: string[]): Options => {
  const options: Options = { apply: false, source: "nubank-csv" };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const next = argv[index + 1];

    if (arg === "--apply") {
      options.apply = true;
      continue;
    }
    if (arg === "--help" || arg === "-h") {
      console.log(usage);
      process.exit(0);
    }
    if (!next || next.startsWith("--")) throw new Error(`Missing value for ${arg}`);

    if (arg === "--user-email") options.userEmail = next;
    else if (arg === "--user-id") options.userId = next;
    else if (arg === "--source") options.source = next;
    else if (arg === "--file-name") options.fileName = next;
    else if (arg === "--bad-account-id") options.badAccountId = next;
    else if (arg === "--bad-account-name") options.badAccountName = next;
    else if (arg === "--from") options.from = next;
    else if (arg === "--to") options.to = next;
    else throw new Error(`Unknown option: ${arg}`);

    index += 1;
  }

  return options;
};

const assertOptions = (options: Options) => {
  if (!options.userEmail && !options.userId) throw new Error("Provide --user-email or --user-id");
  if (!options.badAccountId && !options.badAccountName) throw new Error("Provide --bad-account-id or --bad-account-name");
};

const getDatabaseUrl = () => {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) throw new Error("DATABASE_URL is required");
  return databaseUrl;
};

const getSingleValue = <T>(rows: T[], label: string) => {
  if (rows.length !== 1) throw new Error(`${label}: expected 1 row, found ${rows.length}`);
  return rows[0];
};

const buildBatchPredicate = (options: Options) => {
  const clauses = ["ib.user_id = $1", "ib.source = $2", "t.account_id = $3"];
  const values: string[] = [];

  if (options.fileName) {
    values.push(options.fileName);
    clauses.push(`ib.file_name = $${values.length + 3}`);
  }
  if (options.from) {
    values.push(options.from);
    clauses.push(`t.date >= $${values.length + 3}`);
  }
  if (options.to) {
    values.push(options.to);
    clauses.push(`t.date <= $${values.length + 3}`);
  }

  return { sql: clauses.join(" AND "), values };
};

const main = async () => {
  const options = parseArgs(process.argv.slice(2));
  assertOptions(options);

  const sql = postgres(getDatabaseUrl(), { prepare: false });

  try {
    const userRows = options.userId
      ? await sql.unsafe("SELECT id FROM users WHERE id = $1", [options.userId]) as { id: string }[]
      : await sql.unsafe("SELECT id FROM users WHERE email = $1", [options.userEmail!]) as { id: string }[];
    const user = getSingleValue(userRows, "user");

    const accountRows = options.badAccountId
      ? await sql.unsafe(
          "SELECT id, name, type FROM accounts WHERE user_id = $1 AND id = $2",
          [user.id, options.badAccountId],
        ) as { id: string; name: string; type: string }[]
      : await sql.unsafe(
          "SELECT id, name, type FROM accounts WHERE user_id = $1 AND name = $2",
          [user.id, options.badAccountName!],
        ) as { id: string; name: string; type: string }[];
    const badAccount = getSingleValue(accountRows, "bad account");

    if (badAccount.type === "credit_card") {
      throw new Error("Bad account scope must be the wrongly used checking/bank account, not a credit card");
    }

    const predicate = buildBatchPredicate(options);
    const batchRows = await sql.unsafe(
      `SELECT ib.id AS "batchId", ib.file_name AS "fileName", ib.source, ib.imported_at AS "importedAt",
              COUNT(t.id)::int AS "transactionCount", COALESCE(SUM(t.amount), 0)::int AS "totalAmount"
       FROM import_batches ib
       JOIN transactions t ON t.import_batch_id = ib.id
       WHERE ${predicate.sql}
       GROUP BY ib.id, ib.file_name, ib.source, ib.imported_at
       ORDER BY ib.imported_at DESC`,
      [user.id, options.source, badAccount.id, ...predicate.values],
    ) as CandidateBatch[];

    console.log(`Mode: ${options.apply ? "APPLY" : "DRY-RUN"}`);
    console.log(`User: ${user.id}`);
    console.log(`Bad account: ${badAccount.name} (${badAccount.id}, ${badAccount.type})`);
    console.table(batchRows);

    if (!batchRows.length) return;
    if (!options.apply) {
      console.log("Dry-run only. Re-run with --apply to delete these batches and their transactions.");
      return;
    }

    const batchIds = batchRows.map((batch) => batch.batchId);

    await sql.begin(async (tx) => {
      const transactionRows = await tx.unsafe(
        "SELECT id FROM transactions WHERE user_id = $1 AND account_id = $2 AND import_batch_id = ANY($3)",
        [user.id, badAccount.id, batchIds],
      ) as { id: string }[];
      const transactionIds = transactionRows.map((row: { id: string }) => row.id);

      if (transactionIds.length > 0) {
        await tx.unsafe("DELETE FROM transaction_tags WHERE transaction_id = ANY($1)", [transactionIds]);
        await tx.unsafe("UPDATE obligations SET transaction_id = NULL WHERE transaction_id = ANY($1)", [transactionIds]);
        await tx.unsafe("DELETE FROM transactions WHERE user_id = $1 AND id = ANY($2)", [user.id, transactionIds]);
      }

      await tx.unsafe("DELETE FROM import_batches WHERE user_id = $1 AND id = ANY($2)", [user.id, batchIds]);
    });

    console.log(`Deleted ${batchRows.length} batch(es). Reimport the invoice using credit_card_invoice mode and selected credit card account.`);
  } finally {
    await sql.end();
  }
};

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  console.error(usage);
  process.exit(1);
});
