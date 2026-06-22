-- Migration: Padronizar campos monetários em centavos
--
-- Converte valores monetários persistidos em `real`/reais para `integer`/centavos:
-- - accounts.balance: 1500.50 -> 150050
-- - transactions.amount: 1500.50 -> 150050
--
-- SQLite não suporta `ALTER COLUMN TYPE`; por isso a migration recria as tabelas.
-- Execute via `node --experimental-strip-types lib/db/migrate.ts` para criar backup antes.
-- Rollback: pare a aplicação e restaure o arquivo `finance.db.backup-<timestamp>` criado pelo script.

PRAGMA foreign_keys=OFF;

BEGIN TRANSACTION;

CREATE TABLE accounts_monetary_to_cents (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  context TEXT NOT NULL,
  balance INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'BRL',
  institution TEXT,
  is_active INTEGER NOT NULL DEFAULT 1
);

INSERT INTO accounts_monetary_to_cents (
  id,
  name,
  type,
  context,
  balance,
  currency,
  institution,
  is_active
)
SELECT
  id,
  name,
  type,
  context,
  CAST(ROUND(balance * 100) AS INTEGER),
  currency,
  institution,
  is_active
FROM accounts;

DROP TABLE accounts;
ALTER TABLE accounts_monetary_to_cents RENAME TO accounts;

CREATE TABLE transactions_monetary_to_cents (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  category_id TEXT,
  amount INTEGER NOT NULL,
  type TEXT NOT NULL,
  date TEXT NOT NULL,
  context TEXT,
  account_id TEXT,
  import_batch_id TEXT,
  import_source TEXT,
  recurrence_json TEXT,
  installment_json TEXT,
  reimbursement_json TEXT
);

INSERT INTO transactions_monetary_to_cents (
  id,
  title,
  description,
  category,
  category_id,
  amount,
  type,
  date,
  context,
  account_id,
  import_batch_id,
  import_source,
  recurrence_json,
  installment_json,
  reimbursement_json
)
SELECT
  id,
  title,
  description,
  category,
  category_id,
  CAST(ROUND(amount * 100) AS INTEGER),
  type,
  date,
  context,
  account_id,
  import_batch_id,
  import_source,
  recurrence_json,
  installment_json,
  reimbursement_json
FROM transactions;

DROP TABLE transactions;
ALTER TABLE transactions_monetary_to_cents RENAME TO transactions;

COMMIT;

PRAGMA foreign_keys=ON;
