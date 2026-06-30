# PRD: Importação de Extrato PDF Nubank

## 1. Objetivo

Implementar importação de extratos bancários Nubank em formato PDF, com suporte a PDFs protegidos por senha, extração das movimentações e uso do saldo final do período como saldo real da conta no sistema.

## 2. Problema

Hoje o sistema importa dados financeiros via CSV. Porém extratos bancários reais podem vir em PDF, especialmente extratos mensais de conta. Esses PDFs têm bastante informação textual e podem estar protegidos por senha.

O usuário precisa:

- importar PDF do extrato;
- extrair movimentações corretamente;
- consultar e revisar antes de confirmar;
- atualizar saldo real da conta usando saldo final do extrato;
- reduzir trabalho manual.

## 3. Escopo

### Dentro do escopo

- Importação de extrato PDF Nubank.
- Suporte a PDF com ou sem senha.
- Uso de `pdfjs-dist` para leitura.
- Extração de banco/fonte, período, movimentações, saldo final e possível saldo inicial.
- Preview antes de confirmar.
- Enriquecimento com categorias e tags existentes.
- Deduplicação usando pipeline atual.
- Atualização do saldo da conta com o saldo final do extrato.
- Limite máximo de 5 MB por PDF.
- Apenas o extrato atual pode atualizar o saldo da conta.

### Fora do escopo inicial

- OCR para PDF escaneado.
- Outros bancos além Nubank.
- Fatura de cartão Nubank PDF.
- Reconciliação avançada entre saldo inicial/final e transações ocultas.
- Importação automática por email ou Open Finance.

## 4. Decisões técnicas

### Biblioteca PDF

Usar `pdfjs-dist`.

Motivos:

- suporta PDF protegido por senha;
- extrai texto de PDF real;
- oferece controle explícito para erros de senha;
- evita dependência em parsers PDF mais limitados.

### Fonte nova

Criar novo source:

```ts
"nubank-pdf"
```

Não reaproveitar `"nubank-csv"`, porque PDF tem origem, rastreabilidade, layout e riscos próprios.

### Tipo de documento

Extrato PDF de conta deve ser sempre:

```ts
documentType: "statement"
```

Não deve cair no fluxo de fatura/cartão.

## 5. Fluxo do usuário

1. Usuário abre tela de importação.
2. Seleciona arquivo `.pdf`.
3. Se PDF tiver senha, informa senha.
4. Sistema lê o PDF.
5. Sistema mostra preview:
   - período;
   - conta destino;
   - saldo atual da conta;
   - saldo final extraído;
   - diferença;
   - movimentações encontradas;
   - duplicatas detectadas.
6. Usuário confirma.
7. Sistema:
   - salva movimentações novas;
   - ignora duplicatas;
   - cria batch de importação;
   - atualiza saldo da conta para o saldo final do extrato.
8. Usuário vê confirmação.

## 6. Regra de saldo real

Saldo final extraído do PDF deve virar o saldo real da conta após confirmação.

Exemplo de preview:

```txt
Saldo atual no sistema: R$ 1.250,00
Saldo final do extrato: R$ 1.870,35
Diferença: R$ 620,35

Ao confirmar, o saldo da conta será atualizado para R$ 1.870,35.
```

### Regra de extrato atual

Somente o extrato classificado como atual para a conta pode atualizar `accounts.balance`.

Se o extrato importado não for atual para a conta:

- importar movimentações pode ser permitido;
- atualização automática do saldo deve ser bloqueada por padrão;
- mostrar aviso:

```txt
Este extrato não é o extrato atual desta conta.
As movimentações podem ser importadas, mas o saldo atual não será sobrescrito.
```

Extratos antigos podem importar movimentações, mas nunca atualizam saldo. Extratos futuros ou fora de ordem devem exibir aviso/bloqueio e não sobrescrever saldo, exceto quando forem classificados explicitamente como o extrato atual.

## 7. Modelo de dados esperado

Adicionar metadados ao batch de importação.

Exemplo:

```ts
statementMetadata: {
  source: "nubank-pdf",
  bankName: "nubank",
  periodStart: "2026-05-01",
  periodEnd: "2026-05-31",
  openingBalanceCents?: number,
  closingBalanceCents: number,
  accountName?: string,
  accountDocument?: string,
  balanceWillBeUpdated: boolean,
}
```

Persistência implementada em `import_batches.statement_metadata_json`.

O campo guarda somente metadados operacionais do extrato, como período, saldos, elegibilidade de atualização e status da atualização. Senha do PDF, texto extraído e conteúdo bruto do arquivo nunca devem ser salvos.

## 8. Arquitetura proposta

### Novos arquivos

```txt
lib/import/pdf-extractor.ts
lib/import/sources/nubank-pdf.ts
lib/import/sources/nubank-pdf.test.ts
```

### Arquivos a alterar

```txt
package.json
lib/validations/import.ts
lib/import/sources/index.ts
lib/import/confirm-service.ts
app/api/import/parse/route.ts
components/import/FileUploadStep.tsx
components/import/ImportWizard.tsx
```

## 9. Pipeline técnico

```txt
PDF upload
  ↓
validação client/server: .pdf + máximo 5 MB
  ↓
base64/ArrayBuffer + password?
  ↓
pdfjs-dist extract text
  ↓
detect Nubank PDF
  ↓
parseNubankStatementPdf(text)
  ↓
ParsedRow[] + StatementMetadata
  ↓
enrichRows()
  ↓
preview
  ↓
confirmImport()
  ↓
insert transactions
  ↓
if current statement and user opted in:
  update account.balance = closingBalanceCents
else:
  keep account.balance unchanged and persist warning/status
```

## 10. Contrato do parser

Função proposta:

```ts
parseNubankStatementPdf(input: {
  text: string
  fileName?: string
}): {
  source: "nubank-pdf"
  documentType: "statement"
  metadata: {
    periodStart: string
    periodEnd: string
    openingBalanceCents?: number
    closingBalanceCents: number
  }
  rows: ParsedRow[]
}
```

Cada movimentação deve virar `ParsedRow`:

```ts
{
  date: "2026-05-10",
  description: "Transferência recebida",
  amount: 15000,
  type: "income" | "expense",
  source: "nubank-pdf",
}
```

Valores sempre em centavos.

## 11. Tratamento de senha

### Casos

1. PDF sem senha: extrai normalmente.
2. PDF com senha correta: extrai normalmente.
3. PDF com senha ausente: retornar erro específico.
4. PDF com senha incorreta: retornar erro específico.

Mensagens sugeridas:

```txt
PDF protegido por senha. Informe a senha para continuar.
Senha inválida para este PDF.
```

Senha nunca deve ser persistida.

## 12. Validações

Antes do preview:

- arquivo precisa ser `.pdf`;
- tamanho máximo de 5 MB;
- texto extraído não pode estar vazio;
- fonte precisa ser Nubank;
- período precisa ser encontrado;
- saldo final precisa ser encontrado;
- pelo menos uma movimentação precisa ser encontrada;
- conta destino precisa aceitar `statement`.
- senha, quando enviada, deve ser usada apenas em memória durante a extração.

Antes de confirmar:

- conta ainda existe;
- usuário é dono da conta;
- batch ainda corresponde ao preview;
- duplicatas foram tratadas;
- regra de extrato atual foi reavaliada no servidor;
- extrato antigo pode importar movimentações, mas nunca atualiza `accounts.balance`;
- extrato futuro ou fora de ordem deve exibir status de alerta/bloqueio e não sobrescrever saldo;
- `statement_metadata_json` não pode conter senha, texto extraído nem conteúdo bruto do PDF.

## 13. Critérios de aceite

- [x] Usuário consegue enviar PDF Nubank sem senha.
- [x] Usuário consegue enviar PDF Nubank com senha.
- [x] Erro claro quando senha falta.
- [x] Erro claro quando senha está errada.
- [x] Sistema extrai período do extrato.
- [x] Sistema extrai saldo final.
- [x] Sistema extrai movimentações.
- [x] Preview mostra saldo atual, saldo final e diferença.
- [x] Confirmação cria transações novas.
- [x] Duplicatas são ignoradas ou marcadas.
- [x] Saldo da conta é atualizado para saldo final do PDF quando o extrato é atual.
- [x] Apenas extrato atual atualiza saldo da conta.
- [x] Extrato antigo importa movimentações, mas não sobrescreve saldo.
- [x] Extrato futuro ou fora de ordem não sobrescreve saldo e expõe status de aviso/bloqueio.
- [x] PDF acima de 5 MB é rejeitado com erro claro.
- [x] Testes cobrem parser, extração, limite de tamanho, confirmação e regressões de saldo.

## 14. Riscos

| Risco | Mitigação |
|---|---|
| Layout Nubank muda | Parser isolado por fonte + testes com fixtures |
| PDF sem texto real | Detectar texto vazio; OCR fora do escopo |
| Senha sensível | Nunca salvar senha; usar só na requisição |
| Saldo errado sobrescreve conta | Preview explícito + regra contra extrato antigo |
| PDF grande | Limite de tamanho de 5 MB |
| Parsing frágil | Testes com PDF real e snapshots de texto extraído |

## 15. Fases de implementação

### Fase 1 — Infra PDF

- instalar `pdfjs-dist`;
- criar `extractPdfText`;
- tratar senha;
- teste simples com PDF exemplo.

### Fase 2 — Parser Nubank

- extrair período;
- extrair saldo final;
- extrair movimentações;
- gerar `ParsedRow[]`;
- testes unitários.

### Fase 3 — API

- aceitar PDF/base64;
- adicionar `password?`;
- retornar metadata;
- integrar com `enrichRows`.

### Fase 4 — UI

- aceitar `.pdf`;
- campo de senha opcional;
- preview de saldo;
- alerta de atualização de saldo.

### Fase 5 — Confirmação

- atualizar `confirmStatementImport`;
- salvar metadata do extrato;
- atualizar `accounts.balance`;
- proteger contra extrato antigo.

### Fase 6 — Testes/regressão

- fixture com PDF exemplo;
- teste parser;
- teste API;
- teste confirmação;
- teste saldo final.

## 16. Perguntas em aberto

1. ~~Saldo deve sempre atualizar automaticamente ou usuário pode desmarcar?~~ Resolvido: usuário pode desmarcar; checkbox fica desabilitado quando o extrato não é elegível.
2. ~~Guardamos texto extraído em batch/debug ou nunca persistimos?~~ Resolvido: nunca persistir senha, texto extraído ou PDF bruto.
3. ~~Campo metadata já existe em `import_batches` ou precisa migration?~~ Resolvido: migration adiciona `statement_metadata_json`.

## 17. Recomendação de produto

Implementar saldo com checkbox ligado por padrão:

```txt
[x] Atualizar saldo da conta com o saldo final do extrato
```

Se extrato não for atual, checkbox fica desabilitado e a importação não sobrescreve o saldo atual.
