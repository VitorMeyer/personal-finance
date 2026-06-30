# Task Context: Security input and file validation PRD

Session ID: 2026-06-29-security-input-file-validation
Created: 2026-06-29T00:00:00-03:00
Status: in_progress

## Current Request

Usuário pediu um PRD de segurança com verificações de máximo de caracteres nos inputs. Depois pediu limites mais generosos para descrições/observações e títulos de transação para não bloquear PDFs longos, além de validações para arquivos/PDF. Usuário aprovou criação.

## Context Files (Standards to Follow)

- `.opencode/context/core/standards/code-quality.md`
- `.opencode/context/core/standards/security-patterns.md`
- `.opencode/context/project-intelligence/technical-domain.md`
- `.opencode/context/project-intelligence/auth-patterns.md`
- `graphify-out/GRAPH_REPORT.md`

## Reference Files (Source Material to Look At)

- `lib/validations/import.ts`
- `lib/import/pdf-extractor.ts`
- `components/import/FileUploadStep.tsx`
- `app/api/import/parse/route.ts`
- `app/api/import/confirm/route.ts`
- `docs/prd-nubank-pdf-import.md`

## External Docs Fetched

Nenhum. Projeto já usa Zod e fluxo PDF existente; sem dependência nova.

## Components

- Input text validation
- File upload validation
- PDF extraction safeguards
- Secure error/logging behavior
- Safe persistence rules

## Constraints

- Limites para descrição/observação e títulos devem ser generosos.
- PDF original, senha, base64 e texto bruto extraído não devem ser persistidos.
- Backend deve ser fonte da verdade.
- Frontend deve orientar UX com `maxLength` quando possível.

## Exit Criteria

- [x] PRD criado em `docs/prd-security-input-and-file-validation.md`.
- [x] PRD inclui limites generosos para descrição/observação/título.
- [x] PRD inclui validações para arquivo/PDF.
- [x] PRD referencia padrões e arquivos existentes.
