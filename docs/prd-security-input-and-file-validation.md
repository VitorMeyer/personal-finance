# PRD — Segurança: limites de inputs e validação de arquivos

## 1. Objetivo

Endurecer validações de entrada do sistema para reduzir abuso por payloads grandes, inconsistência entre frontend e backend, falhas de parsing e exposição acidental de dados sensíveis em fluxos com arquivos/PDF.

## 2. Problema

Alguns schemas de validação aceitam strings sem limite máximo explícito. Campos como descrições, observações e títulos precisam de limites generosos para não bloquear dados importados de PDFs, mas ainda devem ter teto técnico para evitar abuso.

Fluxos de importação por arquivo/PDF também precisam manter validações em camadas: frontend, API, parser e persistência.

## 3. Escopo

- Limites máximos para inputs textuais.
- Limites mais generosos para descrições, observações e títulos de transação.
- Validação segura de arquivos usados em importação.
- Validação específica para PDFs.
- Mensagens de erro por campo.
- Critérios de persistência segura para conteúdo extraído.

## 4. Fora de escopo

- Antivírus/antimalware externo.
- OCR de imagens.
- Armazenamento de PDF original.
- Sanitização HTML avançada para rich text.
- Novo sistema de rate limit.
- Mudanças estruturais de banco.

## 5. Requisitos funcionais — inputs textuais

### RF01 — Backend como fonte da verdade

Toda entrada textual deve ter validação server-side com limite máximo explícito.

Critérios:

- Schemas Zod devem usar `.max()` em campos string.
- API deve retornar `400` para valores acima do limite.
- Erro deve seguir formato atual: `{ error, details: fieldErrors }`.
- Nenhum campo string de API deve ficar sem limite documentado.

### RF02 — Frontend deve orientar e bloquear quando possível

Campos textuais devem aplicar `maxLength` quando compatível com UX.

Critérios:

- Inputs simples bloqueiam digitação acima do limite.
- Textareas exibem erro claro quando necessário.
- Mensagens frontend e backend devem ser compatíveis.

### RF03 — Trim antes de validar

Campos textuais devem remover espaços das extremidades antes da validação de tamanho e obrigatoriedade.

Critérios:

- `" Conta "` vira `"Conta"`.
- Campo obrigatório que vira vazio após trim deve falhar.

### RF04 — Limites centralizados

Limites devem ser definidos como constantes reutilizáveis.

Critérios:

- Evitar números mágicos espalhados.
- Frontend e backend devem compartilhar ou espelhar os mesmos valores.
- Nomes das constantes devem indicar domínio do campo.

## 6. Limites propostos

| Campo | Limite |
|---|---:|
| Nome de usuário | 120 caracteres |
| Senha | 128 caracteres |
| Nome de categoria | 120 caracteres |
| Nome de tag | 120 caracteres |
| Nome de conta | 120 caracteres |
| Instituição financeira | 120 caracteres |
| Título de transação | 300 caracteres |
| Descrição/observação manual | 2.000 caracteres |
| Observação importada de PDF | 10.000 caracteres |
| Nome de arquivo | 255 caracteres |
| Ícone | 50 caracteres |
| Cor/hex | 20 caracteres |
| Moeda | 3 caracteres |
| IDs externos/textuais | 100 caracteres |
| Datas em string ISO | 30 caracteres |

Notas:

- Campos derivados de PDF podem ser maiores que campos manuais.
- Texto bruto extraído de PDF não deve ser persistido; deve ser processado temporariamente.
- Se dado importado exceder limite de observação, sistema deve truncar somente se isso for explicitamente aprovado no fluxo; caso contrário, deve rejeitar com erro claro.

## 7. Requisitos funcionais — arquivos/PDF

### RF05 — Validação client-side de arquivo

Frontend deve validar arquivo antes de enviar para API.

Critérios:

- Bloquear tipos não permitidos.
- Validar extensão e MIME type quando disponíveis.
- Validar tamanho antes de leitura por `FileReader`.
- Exibir erro claro para arquivo inválido.

### RF06 — Validação server-side obrigatória

Backend deve repetir todas as validações críticas.

Critérios:

- Não confiar em MIME type enviado pelo navegador.
- Validar extensão, tipo declarado e tamanho decodificado.
- Validar ownership da conta antes de processar documento.
- Validar compatibilidade entre tipo de documento e origem de importação.

### RF07 — Limites de arquivo

Sistema deve rejeitar arquivos acima dos limites técnicos.

Limites propostos:

| Tipo | Limite |
|---|---:|
| PDF | 5 MB inicialmente; pode subir para 10 MB se necessidade real for confirmada |
| CSV/TXT | 5 MB |
| Nome de arquivo | 255 caracteres |
| Páginas PDF | 50 páginas |
| Texto extraído temporário | 200.000 caracteres |

Critérios:

- Tamanho de PDF em base64 deve ser validado pelo tamanho decodificado, não pelo tamanho da string base64.
- Arquivo acima do limite deve ser rejeitado antes do parsing.
- PDF com páginas ou texto acima do limite deve falhar com erro seguro.

### RF08 — Validação específica de PDF

PDF deve passar por validações próprias antes de gerar transações.

Critérios:

- Aceitar somente `.pdf` com tipo compatível.
- Rejeitar PDF inválido/corrompido.
- Rejeitar PDF vazio ou sem texto extraível.
- Para PDF protegido, pedir senha e usar apenas em memória.
- Não persistir senha.
- Não persistir PDF original.
- Não persistir texto bruto extraído.
- Não executar scripts, anexos ou conteúdo ativo do PDF.
- Parser deve operar apenas sobre texto extraído.

### RF09 — Erros seguros de arquivo/PDF

Erros de arquivo devem ser específicos para usuário, mas seguros para produção.

Exemplos:

- `Arquivo excede o limite de 5 MB.`
- `PDF inválido ou corrompido.`
- `PDF protegido por senha. Informe a senha para continuar.`
- `Senha do PDF inválida.`
- `Não foi possível extrair texto do PDF.`

Critérios:

- Produção não deve expor stack trace.
- Logs não devem conter senha, base64, PDF bruto ou texto completo extraído.
- Diagnósticos detalhados só podem aparecer em desenvolvimento.

### RF10 — Persistência segura

Sistema deve persistir somente dados estruturados necessários.

Critérios:

- Não salvar PDF original.
- Não salvar texto bruto extraído.
- Não salvar senha.
- Salvar metadados mínimos e seguros: nome do arquivo sanitizado, origem, período, hash opcional, contagem de linhas, timestamps.
- Revalidar elegibilidade de atualização de saldo no backend antes de confirmar importação.

## 8. Requisitos não funcionais

### Segurança

- Validar toda entrada em boundary server-side.
- Aplicar defesa em profundidade: frontend, API, parser e persistência.
- Evitar logs com conteúdo sensível.
- Reduzir risco de DoS por arquivos grandes ou texto excessivo.

### UX

- Mensagens devem indicar limite de forma clara.
- PDFs longos válidos não devem ser bloqueados por limites pequenos de descrição/observação.
- Campo de senha de PDF deve ser limpo após uso.

### Manutenibilidade

- Limites devem ficar centralizados.
- Testes devem cobrir limites e erros principais.
- Novos schemas devem seguir padrão de `.max()` obrigatório.

## 9. Critérios de aceite

- [ ] Todos os campos string de schemas Zod têm limite máximo explícito.
- [ ] Títulos de transação aceitam até 300 caracteres.
- [ ] Descrições/observações manuais aceitam até 2.000 caracteres.
- [ ] Observações importadas de PDF aceitam até 10.000 caracteres.
- [ ] Frontend aplica `maxLength` nos campos compatíveis.
- [ ] API rejeita payload textual acima do limite com `400`.
- [ ] Arquivos acima do limite são rejeitados antes do parsing.
- [ ] PDF inválido, vazio, protegido sem senha ou com senha errada retorna erro controlado.
- [ ] Senha, PDF original, base64 e texto bruto extraído não são persistidos.
- [ ] Logs não incluem conteúdo sensível.
- [ ] Testes cobrem pelo menos um caso inválido por entidade principal.
- [ ] Testes cobrem PDF oversized, inválido, vazio e protegido.

## 10. Entidades prioritárias

1. Auth
2. Account
3. Transaction
4. Category
5. Tag
6. Obligation
7. Import/PDF

## 11. Riscos e mitigação

| Risco | Mitigação |
|---|---|
| Limite baixo demais bloqueia importações reais | Usar limites generosos para campos derivados de PDF |
| Frontend/backend divergem | Centralizar constantes de limite |
| PDF grande causa lentidão | Validar tamanho, páginas e texto extraído antes de parsing completo |
| Conteúdo sensível aparece em logs | Sanitizar erros e logs |
| Usuário perde informação por truncamento automático | Rejeitar por padrão; truncar só com decisão explícita |

## 12. Métricas de sucesso

- 100% dos campos string de API com limite explícito.
- 0 ocorrência de senha/base64/texto bruto de PDF em logs persistentes.
- 0 erro 500 causado por arquivo/PDF inválido em fluxo esperado.
- 100% dos arquivos inválidos retornam erro 4xx controlado.

## 13. Referências internas

- `lib/validations/import.ts`
- `lib/import/pdf-extractor.ts`
- `components/import/FileUploadStep.tsx`
- `app/api/import/parse/route.ts`
- `app/api/import/confirm/route.ts`
- `docs/prd-nubank-pdf-import.md`
- `.opencode/context/core/standards/security-patterns.md`
- `.opencode/context/project-intelligence/technical-domain.md`
