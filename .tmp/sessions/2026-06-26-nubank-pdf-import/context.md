# Task Context: Importação de Extrato PDF Nubank

Session ID: 2026-06-26-nubank-pdf-import
Created: 2026-06-26T00:00:00-03:00
Status: in_progress

## Current Request

Usuário quer trabalhar na importação de extratos de conta em PDF, usando o arquivo de exemplo `/Users/vitormeyer/codigos/personalFinance/NU_122603331_01MAI2026_31MAI2026.pdf`. PDFs podem ou não ter senha, então a implementação deve usar `pdfjs-dist`. O saldo final do período deve ser usado como base para o saldo real da conta, simplificando a função do usuário. Foi solicitado salvar um PRD detalhado e criar tarefas detalhadas via TaskManager.

Decisões aprovadas depois do PRD inicial:
- Tamanho máximo do PDF: 5 MB.
- Apenas extrato atual deve atualizar saldo da conta.
- Extratos antigos podem importar movimentações, mas não atualizam saldo.
- Extratos futuros ou fora de ordem devem gerar aviso/bloqueio e não atualizar saldo, exceto se classificados como extrato atual.

## Context Files (Standards to Follow)

- `.opencode/context/core/standards/code-quality.md`
- `.opencode/context/core/workflows/component-planning.md`
- `AGENTS.md`
- `DESIGN.md`

## Reference Files (Source Material to Look At)

- `docs/prd-nubank-pdf-import.md`
- `graphify-out/GRAPH_REPORT.md`
- `NU_122603331_01MAI2026_31MAI2026.pdf`
- `Nubank_2026-06-28.csv`
- `types/import.ts`
- `types/finance.ts`
- `lib/import/csv-parser.ts`
- `lib/import/sources/index.ts`
- `lib/import/normalizer.ts`
- `lib/import/confirm-service.ts`
- `lib/import/document-mode.ts`
- `lib/import/matcher.ts`
- `lib/validations/import.ts`
- `lib/finance/currency.ts`
- `lib/db/schema.ts`
- `lib/db/data-access.ts`
- `app/api/import/parse/route.ts`
- `app/api/import/confirm/route.ts`
- `components/import/FileUploadStep.tsx`
- `components/import/ImportWizard.tsx`
- `lib/import/sources.test.ts`
- `lib/import/regression.test.ts`
- `docs/repair-bad-nubank-import.md`
- `exemplosPlataforma/diagram_plataforma.md`
- `package.json`

## External Docs Fetched

No ExternalScout fetch has been completed yet. Before implementation, fetch current `pdfjs-dist` documentation for Node/Next.js usage, password handling, worker setup, text extraction, and error codes.

## Components

1. PDF extraction infrastructure with `pdfjs-dist`.
2. Nubank PDF statement parser.
3. Import API request/response changes.
4. Import UI upload/password/preview changes.
5. Confirmation flow changes to update account balance from closing balance.
6. Regression/unit tests for parser, API, confirmation, and balance update.

## Constraints

- Follow modular, functional, testable code style from code-quality context.
- Always read `graphify-out/GRAPH_REPORT.md` before source-file discovery; graph already marks import flow around Community 16 and core abstractions `Account` and `Transaction`.
- PDF source must be separate from CSV source: `nubank-pdf`.
- Document mode for this feature is `statement`, never `credit_card_invoice`.
- Password must never be persisted.
- `closingBalanceCents` must be extracted as metadata, not inserted as a transaction.
- PDF max size is 5 MB.
- On confirm, account balance should update to `closingBalanceCents` only when the statement is classified as current for that account.
- Older statements may import movements but must not update balance.
- Future/out-of-order statements require warning/blocking metadata and must not update balance unless classified as current.
- Existing deduplication and enrichment pipeline should be reused.
- Amounts are integer cents.
- Dates should be ISO `YYYY-MM-DD`.
- Stop on validation/test/build failure; report first before fixing.

## Exit Criteria

- [ ] PRD exists at `docs/prd-nubank-pdf-import.md`.
- [ ] TaskManager creates `.tmp/tasks/nubank-pdf-import/task.json` and detailed `subtask_NN.json` files.
- [ ] Tasks cover dependency install/docs, PDF extraction, parser, API, UI, confirmation, and tests.
- [ ] Each task separates standards files in `context_files` from source references in `reference_files`.
- [ ] Tasks identify dependency order and parallel-safe work.
