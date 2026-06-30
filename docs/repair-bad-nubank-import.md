# Repair bad Nubank invoice import

Use this when a Nubank credit-card invoice was imported as a bank/checking statement, causing invoice rows to be inserted into the wrong Nubank checking account.

## Safety

1. Run a database backup first:
   ```bash
   bash scripts/pg-backup.sh
   ```
2. Run dry-run first. It prints matched batches and transaction totals without modifying data.
3. Use `--apply` only after confirming the scope: user, source, file name, wrong account, and date range.

## Dry-run

```bash
DATABASE_URL="postgresql://..." node --experimental-strip-types scripts/repair-bad-nubank-import.ts \
  --user-email vitor@gmail.com \
  --source nubank-csv \
  --file-name Nubank_2026-06-28.csv \
  --bad-account-name "Conta Nubank" \
  --from 2026-05-01 \
  --to 2026-06-30
```

Expected output: table of candidate `import_batches` whose transactions are scoped to the wrong checking/bank account.

## Apply

```bash
DATABASE_URL="postgresql://..." node --experimental-strip-types scripts/repair-bad-nubank-import.ts \
  --user-email vitor@gmail.com \
  --source nubank-csv \
  --file-name Nubank_2026-06-28.csv \
  --bad-account-name "Conta Nubank" \
  --from 2026-05-01 \
  --to 2026-06-30 \
  --apply
```

The script deletes:

- `transaction_tags` for matched transactions
- matched `transactions`
- matched `import_batches`
- `obligations.transaction_id` references are nulled before transaction deletion

It does **not** delete unrelated manual transactions, unrelated batches, or credit-card bills.

## Reimport

After apply:

1. Go to import flow.
2. Select `Fatura` / `credit_card_invoice` mode.
3. Select the Nubank credit-card account, not the checking account.
4. Upload `Nubank_2026-06-28.csv` again.
5. Confirm preview totals and ensure `Pagamento recebido` rows are summarized but not imported as income.
