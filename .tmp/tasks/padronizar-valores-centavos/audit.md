# Audit: Padronização de Valores Monetários em Centavos

Subtask: `padronizar-valores-centavos-01`  
Data: 2026-06-14

## Contrato monetário proposto

- Todo valor monetário interno deve ser representado como `number` inteiro em **centavos**.
- Exemplo: `R$ 800,00` → `80000`; `R$ 168,62` → `16862`.
- Banco, tipos de domínio, validações, APIs internas, cálculos, seeds, mocks e importação devem usar centavos.
- Entrada/exibição em UI é a borda do sistema:
  - parsing BRL/decimal → centavos via helper centralizado;
  - centavos → string decimal/BRL via helper centralizado.
- `formatCurrency()` deve formatar centavos como BRL, ou delegar para helper como `formatCentsToBRL()`.
- Conversão `/ 100` ou `* 100` deve acontecer apenas nas bordas: parse/importação/migração/exibição. Cálculos de negócio devem operar sem conversão.

## Campos monetários no schema atual

| Tabela | Campo | Tipo atual | Escala atual inferida | Ação |
|---|---:|---|---|---|
| `accounts` | `balance` | `real` | decimal/reais | Migrar para `integer` centavos |
| `transactions` | `amount` | `real` | decimal/reais | Migrar para `integer` centavos |
| `monthly_budgets` | `total_budget_amount` | `integer` | centavos | Manter |
| `monthly_budgets` | `planned_amount` | `integer` | centavos | Manter |
| `savings_goals` | `target_amount` | `integer` | centavos | Manter |
| `savings_goals` | `current_saved_amount` | `integer` | centavos | Manter |
| `savings_goal_contributions` | `planned_amount` | `integer` | centavos | Manter |
| `savings_goal_contributions` | `actual_amount` | `integer` nullable | centavos | Manter |

Observação: `types/finance.ts` usa `number` para todos os valores monetários, sem documentar a escala. Após padronização, esses campos devem ser comentados/documentados como centavos.

## Helpers monetários encontrados

| Local | Função | Comportamento atual | Problema/Ação |
|---|---|---|---|
| `lib/finance/currency.ts` | `decimalToCents(value: string)` | converte string BR/decimal para centavos, limita a mínimo `0` | Manter/renomear para contrato mais explícito; cobrir edge cases |
| `lib/finance/currency.ts` | `centsToDecimal(value: number)` | converte centavos para string decimal `pt-BR` | Manter |
| `components/budgets/SavingsGoalForm.tsx` | `decimalToCents` inline | duplicata local | Remover e importar do helper central |
| `components/budgets/SavingsGoalForm.tsx` | `centsToDecimal` inline | duplicata local | Remover e importar do helper central |
| `components/dashboard/formatters.ts` | `formatCurrency(value: number)` | `Intl.NumberFormat(...).format(value)` | Bug: formata centavos como reais quando recebe budget/savings; deve delegar para helper de centavos |
| `lib/import/sources/index.ts` | `parseBrazilianAmount(value: string)` | usa `parseFloat` e retorna decimal/reais | Migrar para parse centralizado que retorna centavos com sinal preservado |
| `components/dashboard/DashboardCharts.tsx` | `formatCompactCurrency(value)` | compacta `value` diretamente como BRL | Após contrato, deve receber centavos ou delegar a helper compacto de centavos |

## Usos de `parseFloat()` em campos monetários

| Local | Linha | Campo | Situação |
|---|---:|---|---|
| `components/accounts/AccountForm.tsx` | 32 | `balance` | Envia decimal/reais; substituir por `MoneyInput` ou `decimalToCents()` |
| `components/transactions/TransactionForm.tsx` | 50 | `amount` | Envia decimal/reais; substituir por `MoneyInput` ou `decimalToCents()` |
| `lib/import/sources/index.ts` | 133 | `amount` importado | Parser retorna decimal/reais; substituir por helper centralizado de centavos |

Não foram encontrados outros `parseFloat()` em arquivos `.ts`/`.tsx` sob `components/` e `lib/`.

## Call sites de `formatCurrency()` e escala esperada

### Já deveriam estar em centavos hoje

| Local | Valores | Risco atual |
|---|---|---|
| `components/budgets/SpendingBudgetTable.tsx` | `row.spentAmount`, `row.remainingAmount` | Alto: mistura `transactions.amount` decimal com `plannedAmount` centavos; exibição pode ficar 100x errada |
| `components/budgets/IncomeBudgetTable.tsx` | `row.receivedAmount`, `row.remainingAmount` | Alto: receitas vêm de transações decimais e budgets em centavos |
| `components/budgets/SavingsGoalsSection.tsx` | `targetAmount`, `currentSavedAmount`, contribuição sugerida, restante | Alto: savings já são centavos, formatter atual exibe 100x maior |
| `components/budgets/BudgetSummaryCards.tsx` | resumos de orçamento | Alto: valores de budget/savings já são centavos |
| `components/dashboard/DashboardView.tsx` linhas 337-339 | budget por categoria | Alto: valores de budget são centavos |
| `components/dashboard/DashboardCharts.tsx` | tooltips/labels de gráficos de budget/cashflow | Médio/alto: séries podem misturar transaction decimal e budget cents |

### Hoje parecem receber decimal/reais, mas devem migrar para centavos

| Local | Valores | Ação após migração |
|---|---|---|
| `components/accounts/AccountListClient.tsx` | `account.balance`, `sumBalances()` | Após migrar `accounts.balance`, `formatCurrency()` deve formatar centavos |
| `components/transactions/TransactionListClient.tsx` | `transaction.amount` | Após migrar `transactions.amount`, formatar centavos |
| `components/dashboard/TransactionItem.tsx` | `transaction.amount` | Após migrar, formatar centavos |
| `components/import/PreviewStep.tsx` | `row.amount`, totais importados | Após converter importação para centavos, formatar centavos |
| `components/dashboard/FinancialMetricCard.tsx` | metric `value` | Após aggregations em centavos, formatar centavos |
| `components/dashboard/PortfolioHeader.tsx` | `summary.total`, `monthlyChange` | Após accounts/transactions em centavos, formatar centavos |
| `components/dashboard/TransactionInsightCards.tsx` | totais de recorrência, parcelas, reembolsos | Após transações/reembolsos em centavos, formatar centavos |
| `components/dashboard/DashboardView.tsx` linhas 102, 275-278, 304 | métricas, resumo, renda | Após aggregations/transações em centavos, formatar centavos |

Conclusão: para a padronização completa, é mais seguro alterar `formatCurrency()` para o contrato novo de centavos e atualizar todos os produtores de dados para entregar centavos. Durante uma migração parcial, seria necessário introduzir um alias explícito para evitar confusão.

## Caminho exato do bug `800,00` → `80.000,00`

1. Na tela de orçamento, `SpendingBudgetTable.tsx` usa `MoneyInput` para `plannedAmount`.
2. `MoneyInput` recebe/retorna centavos: `decimalToCents("800,00")` → `80000`.
3. `upsertCategoryBudget()` persiste `plannedAmount: 80000` em `monthly_budgets.planned_amount` (`integer`).
4. `getMonthlyBudgetPlan()` recupera `plannedAmount` em centavos.
5. `buildCategoryBudgetRow()` calcula `remainingAmount = plannedAmount - spentAmount`.
6. Hoje `spentAmount` vem de `transactions.amount`, que está em `real` decimal. Isso mistura `80000` centavos com `168.62` reais.
7. O resultado fica em escala inválida: `80000 - 168.62 = 79831.38`.
8. `SpendingBudgetTable.tsx` chama `formatCurrency(row.remainingAmount)`.
9. `formatCurrency()` formata `79831.38` diretamente como reais: `R$ 79.831,38`.

Há dois problemas simultâneos:

- cálculo mistura centavos e reais;
- formatter não sabe que valores de orçamento/savings estão em centavos.

## Riscos principais

- **Migração de dados existentes:** `accounts.balance` e `transactions.amount` precisam ser convertidos de reais para centavos uma vez, com backup/rollback.
- **Compatibilidade temporária:** se `formatCurrency()` for alterado antes de migrar todos os produtores, telas que ainda enviam reais passam a exibir 100x menor.
- **Importação CSV:** parser atual retorna decimal; precisa preservar sinal para inferir tipo e depois salvar `Math.abs(cents)`.
- **Reembolsos:** `expectedAmount` e `receivedAmount` vivem dentro de JSON (`reimbursementJson`) e também são monetários. Devem ser auditados/migrados caso já existam dados persistidos.
- **Testes/mocks:** vários testes usam literais como `1000`, `5000`, `101.88`; depois da padronização devem indicar centavos e ajustar expectativas.
- **Gráficos compactos:** `formatCompactCurrency()` em `DashboardCharts.tsx` formata valor direto e deve seguir o contrato de centavos.

## Próximas ações recomendadas

1. Criar helpers centrais em `lib/finance/currency.ts`:
   - `parseBRLToCents()`;
   - `decimalToCents()` como alias/compatibilidade se desejado;
   - `centsToDecimal()`;
   - `formatCentsToBRL()`;
   - opcional: `formatCompactCentsToBRL()`.
2. Alterar `components/dashboard/formatters.ts` para delegar `formatCurrency()` ao helper de centavos.
3. Migrar schema e dados (`accounts.balance`, `transactions.amount` e valores monetários em JSON, se aplicável).
4. Atualizar forms/importação/validações para produzir inteiros em centavos.
5. Atualizar cálculos, mocks e testes para operar em centavos.

## Checklist da subtask 01

- [x] Listar todos os campos monetários no schema com tipo atual (`real` vs `integer`).
- [x] Listar helpers monetários e duplicações.
- [x] Listar usos de `parseFloat()` em campos monetários.
- [x] Listar call sites de `formatCurrency()` e expectativa de escala.
- [x] Documentar contrato monetário: valores internos em centavos; exibição via helper de centavos.
- [x] Identificar caminho do bug `SpendingBudgetTable` → cálculos → formatter/importância de escala.
- [x] Criar este documento em `.tmp/tasks/padronizar-valores-centavos/audit.md`.
