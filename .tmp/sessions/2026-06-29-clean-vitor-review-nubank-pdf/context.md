# Task Context: Clean Vitor Data and Review Nubank PDF Parse

Session ID: 2026-06-29-clean-vitor-review-nubank-pdf
Created: 2026-06-29T00:00:00-03:00
Status: in_progress

## Current Request
User says backup not needed because `vitor@gmail.com` is test user. Delete data. Also make `Diagnóstico do PDF Nubank` open always in dev so user can inspect and define parser info.

## Context Files (Standards to Follow)
- .opencode/context/core/standards/code-quality.md
- .opencode/context/core/workflows/component-planning.md

## Reference Files (Source Material to Look At)
- graphify-out/GRAPH_REPORT.md
- scripts/repair-bad-nubank-import.ts
- docs/repair-bad-nubank-import.md
- lib/import/sources/nubank-pdf.ts
- lib/import/sources/nubank-pdf.test.ts
- app/api/import/parse/route.ts
- lib/import/pdf-extractor.ts
- components/import/ImportWizard.tsx
- components/import/PdfParseDiagnosticSheet.tsx

## External Docs Fetched
None.

## Components
- Test user data cleanup for `vitor@gmail.com`
- Dev PDF diagnostic UI behavior
- Nubank PDF parse review focused on transfer line vs daily total line

## Constraints
- Backup intentionally skipped per user request.
- Delete data only for `vitor@gmail.com`.
- Passwords must never persist in DB, logs, diagnostics, batch metadata, or client state after parse.
- Keep diagnostic dev-only.

## Exit Criteria
- [ ] `vitor@gmail.com` imported test data cleaned.
- [ ] Nubank PDF diagnostic opens on successful parse in development.
- [ ] Parser review identifies whether transaction value line is confused with daily total and proposes/implements fix if needed.
- [ ] Tests/lint/build pass or failures reported before fixing.
