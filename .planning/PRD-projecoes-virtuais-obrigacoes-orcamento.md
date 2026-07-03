# PRD: Projeções Virtuais de Obrigações Recorrentes no Orçamento

## 1. Objetivo

Implementar projeções virtuais de obrigações recorrentes no orçamento mensal, permitindo que compromissos como aluguel, mensalidade, assinaturas e contas recorrentes apareçam em meses futuros sem criar dezenas de linhas reais no banco.

A alteração deve separar claramente:

- **Realizado**: transações efetivamente pagas/recebidas.
- **Materializado**: compromissos futuros com identidade própria porque derivam de evento fechado, como parcelamentos.
- **Virtual/projetado**: ocorrências futuras derivadas de recorrência, usadas para visualização, planejamento e alertas, sem persistência automática.

## 2. Problema

Hoje uma obrigação recorrente salva `recurrence_json`, mas a recorrência não é expandida no orçamento futuro.

Exemplo observado:

- obrigação `Aluguel` criada em julho/2026;
- categoria `casa`;
- valor R$ 8.000,00;
- recorrência mensal;
- orçamento da categoria em julho existe;
- meses seguintes não mostram impacto orçamentário nem ocorrência projetada.

Isso cria lacuna entre expectativa do usuário e comportamento do sistema:

- usuário entende aluguel como compromisso mensal;
- sistema trata apenas ocorrência com `dueDate` em julho;
- gráficos futuros e categorias ficam artificialmente vazios;
- orçamento parece disponível mesmo com obrigações assumidas.

## 3. Escopo

### Dentro do escopo

- Projetar virtualmente obrigações recorrentes em meses futuros.
- Exibir obrigações virtuais no orçamento mensal selecionado.
- Somar obrigações virtuais como **comprometido/projetado**, não como realizado.
- Separar visualmente valores planejados, realizados, comprometidos e projetados.
- Suportar recorrência mensal inicialmente.
- Respeitar `startsAt`, `endsAt`, `interval` e `occurrences` quando disponíveis.
- Não criar `monthly_budgets` automaticamente para cada mês futuro.
- Não criar `obligations` futuras automaticamente apenas por recorrência.
- Manter parcelamentos como exceção materializada quando já houver compromisso fechado.
- Preservar regras anti-duplicidade de cartão de crédito.
- Materializar ocorrência virtual quando usuário pagar, editar especificamente, cancelar ou confirmar ocorrência.

### Fora do escopo inicial

- Editor avançado de séries recorrentes com opções “esta ocorrência”, “esta e próximas”, “toda a série”.
- Recorrência complexa diária/semanal com calendário avançado.
- Reajuste automático por inflação/IPCA.
- Previsão probabilística ou IA.
- Sincronização Open Finance.
- Criação automática de orçamento planejado (`planned_amount`) a partir de obrigação recorrente sem confirmação do usuário.

## 4. Modelo conceitual

### 4.1 Realizado

Movimento efetivo de caixa.

Exemplos:

- transação Pix paga;
- salário recebido;
- obrigação paga que criou transação;
- fatura quitada.

No sistema:

- `transactions` reais;
- `obligations.status = "paid"` com `paidAt`;
- `credit_card_bills.status = "paid"`.

### 4.2 Materializado

Compromisso futuro com identidade persistida porque já existe evento fechado.

Exemplos:

- compra parcelada 10x;
- parcelas futuras importadas/reconciliáveis;
- fatura de cartão aberta/confirmada;
- ocorrência recorrente que usuário editou/pagou/cancelou individualmente.

No sistema:

- transações com `projectionStatus = "projected" | "confirmed" | "reconciled"`;
- parcelas ligadas a `installmentPlanId`;
- budgets futuros criados por `ensureCategoryBudgetForMonth()` para parcelas, quando aplicável.

### 4.3 Virtual/projetado

Ocorrência futura derivada de regra recorrente, calculada em tempo de leitura.

Exemplos:

- aluguel mensal pelos próximos 48 meses;
- mensalidade escolar;
- assinatura recorrente;
- obrigação recebível recorrente.

No sistema:

- não cria linha em `obligations` por padrão;
- não cria linha em `monthly_budgets` por padrão;
- retorna item marcado como projeção no payload do orçamento;
- pode virar materializado se usuário agir sobre a ocorrência.

## 5. Princípios de produto

1. **Banco não deve ser calendário infinito**  
   Recorrência longa não deve gerar dezenas/centenas de linhas só para visualização.

2. **Orçamento planejado é decisão do usuário**  
   Obrigação recorrente pode sugerir ajuste, mas não deve alterar `planned_amount` automaticamente.

3. **Compromisso não é gasto realizado**  
   Obrigação pendente/projetada deve aparecer como comprometido, não como gasto pago.

4. **Parcelamento é exceção materializada**  
   Parcela futura vem de compra já contratada, com valor e quantidade fechados. Pode ser persistida.

5. **Virtual deve ser distinguível**  
   UI, API e gráficos devem identificar item projetado para evitar confusão com dado real.

## 6. Regras funcionais

### 6.1 Obrigação recorrente

Dada obrigação base:

```txt
title: Aluguel
amount: 800000
type: payable
status: pending
dueDate: 2026-07-15
categoryId: casa
recurrence: { frequency: "monthly", interval: 1, startsAt: "2026-07-15" }
```

Ao abrir orçamento de agosto/2026, sistema deve gerar ocorrência virtual:

```txt
title: Aluguel
amount: 800000
type: payable
status: pending
dueDate: 2026-08-15
categoryId: casa
isVirtualProjection: true
sourceObligationId: <id obrigação julho>
```

### 6.2 Horizonte de projeção

Projeção deve ocorrer sob demanda para mês solicitado.

Exemplo:

- usuário seleciona julho/2030;
- sistema calcula ocorrência correspondente se recorrência ainda ativa;
- não precisa ter criado 48 ocorrências intermediárias.

### 6.3 Limites de recorrência

Projeção deve respeitar:

- `startsAt`: primeira data válida;
- `endsAt`: não projetar após fim;
- `interval`: a cada N meses;
- `occurrences`: número máximo de ocorrências, quando definido;
- cancelamento da série base;
- exceções materializadas, quando existirem em fase futura.

### 6.4 Mês de impacto

Para obrigação pendente ou virtual:

```txt
impactMonth = dueDate
```

Para obrigação paga:

```txt
impactMonth = paidAt
```

Para fatura de cartão:

```txt
impactMonth = paidAt ?? expectedPaymentDate ?? dueDate
```

### 6.5 Cartão de crédito

Obrigação ligada a `creditCardBillId` não deve gerar impacto direto duplicado.

Regra permanece:

```txt
obligation.creditCardBillId != null → ignorar no budget-impact direto
```

A fatura agregada cobre impacto de caixa, enquanto compras carregam categorias de consumo.

### 6.6 Orçamento planejado vs comprometido

Obrigação virtual não altera `plannedAmount`.

Categoria deve poder mostrar:

```txt
Planejado: R$ 2.000
Realizado: R$ 0
Comprometido: R$ 8.000
Disponível atual: R$ 2.000
Disponível realista: -R$ 6.000
```

Fórmulas:

```txt
realizado = transações pagas/recebidas no mês de impacto
comprometido = obrigações pendentes reais + obrigações virtuais do mês
disponível atual = planejado - realizado
disponível realista = planejado - realizado - comprometido
ajuste necessário = max(0, comprometido + realizado - planejado)
```

## 7. Regras para parcelamentos

Parcelamentos continuam sendo materializados quando o sistema já conhece parcelas futuras.

Motivo:

- compra já aconteceu;
- quantidade de parcelas é fechada;
- valor de cada parcela é conhecido;
- reconciliação futura precisa identidade;
- fatura futura pode depender da parcela.

Comportamento atual aceitável:

```txt
Transação parcelada → cria/atualiza orçamento futuro da categoria via ensureCategoryBudgetForMonth()
```

Esse comportamento não deve ser generalizado para obrigações recorrentes abertas.

## 8. API e contratos

### 8.1 BudgetMonthObligation

Adicionar campos opcionais ao contrato exposto no orçamento:

```ts
type BudgetMonthObligation = {
  id: string;
  title: string;
  type: "payable" | "receivable";
  status: "pending" | "paid" | "canceled";
  amount: number;
  dueDate: string;
  context: FinanceContext;
  description?: string | null;
  categoryId?: string | null;
  accountId?: string | null;
  paidAt?: string | null;
  isVirtualProjection?: boolean;
  sourceObligationId?: string;
  projectionKey?: string;
};
```

`projectionKey` deve ser determinístico:

```txt
<sourceObligationId>:YYYY-MM-DD
```

### 8.2 BudgetPlanCategory

Adicionar campos de comprometimento:

```ts
type BudgetPlanCategory = {
  category: Category;
  budget: MonthlyBudget | null;
  spentAmount: number;
  committedAmount?: number;
  projectedAmount?: number;
  realisticRemainingAmount?: number;
};
```

Campos opcionais mantêm compatibilidade.

### 8.3 Budget impact

`BudgetImpactItem` deve distinguir projeções virtuais:

```ts
type BudgetImpactItem = {
  source: "transaction" | "obligation" | "credit_card_bill";
  projectionKind?: "real" | "materialized" | "virtual";
  sourceObligationId?: string;
};
```

## 9. Fluxo do usuário

### 9.1 Criação de obrigação recorrente

1. Usuário cria obrigação `Aluguel` em julho.
2. Marca recorrência mensal.
3. Sistema salva uma obrigação base com `recurrence_json`.
4. Sistema não cria obrigações futuras.
5. Sistema não cria orçamentos futuros.

### 9.2 Visualização de mês futuro

1. Usuário navega para agosto.
2. Sistema busca obrigações reais de agosto.
3. Sistema busca obrigações recorrentes ativas antes/de agosto.
4. Sistema projeta ocorrências virtuais para agosto.
5. UI mostra item com label “Projetado”.
6. Categoria mostra valor em “Comprometido”.

### 9.3 Pagamento de ocorrência virtual

1. Usuário clica em pagar ocorrência virtual de agosto.
2. Sistema materializa obrigação de agosto ou cria pagamento vinculado à série.
3. Sistema cria transação real dentro de mesma operação atômica.
4. Ocorrência deixa de ser apenas virtual.
5. Próximos meses continuam virtuais.

### 9.4 Ajuste de orçamento

1. Categoria mostra `comprometido > planejado`.
2. UI sugere “Ajustar orçamento para R$ X”.
3. Usuário confirma.
4. Só então `monthly_budgets.planned_amount` é criado/alterado.

## 10. UI

### 10.1 Tabela de obrigações do mês

Itens virtuais devem exibir:

- badge “Projetado”;
- referência à série original;
- vencimento calculado;
- ação “Pagar”;
- ação futura “Editar ocorrência”;
- ação futura “Cancelar ocorrência”.

### 10.2 Categorias de gasto

Tabela de gastos deve distinguir:

- planejado;
- realizado;
- comprometido;
- disponível realista.

Exemplo:

```txt
Casa
Planejado: R$ 2.000
Realizado: R$ 0
Comprometido: R$ 8.000
Disponível realista: -R$ 6.000
Status: ajuste necessário
```

### 10.3 Gráficos futuros

Gráficos devem diferenciar visualmente:

- realizado;
- materializado;
- virtual/projetado.

Meses futuros podem ser compostos por dados virtuais sem persistência.

## 11. Arquitetura sugerida

### 11.1 Funções puras de projeção

Criar módulo de domínio puro, por exemplo:

```txt
lib/finance/recurring-obligations.ts
```

Funções sugeridas:

```ts
isRecurringObligationActiveForMonth(obligation, year, month): boolean
getProjectedObligationDueDate(obligation, year, month): string | null
projectObligationForMonth(obligation, year, month): BudgetMonthObligation | null
projectObligationsForMonth(obligations, year, month): BudgetMonthObligation[]
```

Requisitos:

- funções puras;
- sem acesso direto ao banco;
- entrada explícita;
- testes unitários cobrindo boundaries.

### 11.2 Integração budget

`getMonthlyBudgetPlan()` deve:

1. buscar budgets reais do mês;
2. buscar obrigações reais do mês;
3. buscar obrigações recorrentes candidatas;
4. projetar ocorrências virtuais para mês selecionado;
5. remover duplicatas quando ocorrência já foi materializada;
6. retornar obrigações reais + virtuais separáveis.

### 11.3 Integração budget-impact

`getBudgetImpactItems()` deve aceitar obrigações virtuais ou receber lista já expandida.

Preferência:

```txt
budget-impact não busca banco nem expande recorrência sozinho;
camada de data-access fornece obrigações reais + virtuais.
```

## 12. Deduplicação e identidade

### 12.1 Identidade virtual

Ocorrência virtual não tem `id` real de banco.

Usar ID determinístico apenas para UI:

```txt
virtual:<sourceObligationId>:YYYY-MM-DD
```

### 12.2 Evitar duplicidade

Se existir obrigação materializada para mesma série e mês, ocultar virtual correspondente.

Critérios iniciais:

- mesmo `sourceObligationId` quando campo existir; ou
- mesma série base + mesma data calculada; ou
- fallback conservador por título/categoria/valor/data apenas se necessário.

## 13. Dados e migrations

### Fase inicial

Sem migration obrigatória.

Usar campos existentes:

- `obligations.recurrence_json`;
- `obligations.source`;
- `obligations.status`;
- `transactions.projection_status`.

### Fase futura opcional

Adicionar campos para suportar exceções e materialização de séries:

```txt
obligations.series_id
obligations.source_obligation_id
obligations.occurrence_date
obligation_series_exceptions
```

## 14. Critérios de aceite

### Obrigação recorrente mensal

Dado aluguel mensal iniciado em julho/2026, quando usuário abrir agosto/2026, então orçamento deve exibir aluguel como obrigação projetada.

### Não persistência automática

Dado aluguel mensal com horizonte de 4 anos, quando usuário abrir dezembro/2030, então sistema não deve ter criado automaticamente 48 linhas em `obligations` nem `monthly_budgets`.

### Categoria comprometida

Dado obrigação projetada com categoria `casa`, quando abrir orçamento do mês projetado, então categoria deve somar valor em `committedAmount`/`projectedAmount`, não em `spentAmount`.

### Realizado separado

Dado obrigação projetada pendente, então valor não deve aparecer como gasto realizado.

### Pagamento materializa

Dado usuário paga uma ocorrência virtual, então sistema deve criar registro real necessário e transação real em operação atômica.

### Parcelamento preservado

Dado compra parcelada já existente, então parcelas futuras continuam aparecendo conforme fluxo materializado atual.

### Cartão sem duplicidade

Dado obrigação ligada à fatura de cartão, então sistema não deve duplicar impacto no orçamento.

## 15. Métricas de sucesso

- Usuário vê obrigações recorrentes em meses futuros sem criação massiva de dados.
- Categorias mostram diferença entre realizado e comprometido.
- Gráficos futuros indicam valores projetados.
- Nenhuma duplicidade entre obrigação, fatura e transação.
- Testes cobrem projeção mensal, intervalos, fim de recorrência e materialização.

## 16. Riscos

### Confusão entre planejado e comprometido

Mitigação: labels claros e tooltips.

### Duplicidade com ocorrência materializada

Mitigação: `projectionKey` determinístico e testes de dedupe.

### Edição de séries recorrentes

Mitigação: fase inicial só permite pagar ocorrência; edição avançada fica fora do escopo.

### Performance em horizontes longos

Mitigação: projetar apenas mês solicitado ou janela explícita do gráfico.

## 17. Fases sugeridas

### Fase 1 — Projeção virtual no orçamento mensal

- Funções puras de recorrência mensal.
- Expandir obrigações recorrentes para mês selecionado.
- Retornar `isVirtualProjection` no budget API.
- Mostrar badge “Projetado”.

### Fase 2 — Categorias com comprometido

- Adicionar `committedAmount` e `projectedAmount` nas categorias.
- UI mostra planejado/realizado/comprometido/disponível realista.

### Fase 3 — Gráficos futuros

- Separar séries realizadas, materializadas e virtuais.
- Ajustar dashboard para legenda de projeção.

### Fase 4 — Materialização de ocorrência virtual

- Pagar ocorrência virtual.
- Criar ocorrência real/transaction atomically.
- Deduplicar virtual após materialização.

### Fase 5 — Exceções e edição de série

- Editar uma ocorrência.
- Cancelar uma ocorrência.
- Editar esta e próximas.
- Encerrar série.

## 18. Perguntas em aberto

1. Horizonte padrão dos gráficos deve ser 6, 12 ou 24 meses?
2. Pagar ocorrência virtual deve criar obrigação real primeiro ou criar transação com referência à série?
3. Devemos permitir ajuste automático sugerido de orçamento planejado?
4. `committedAmount` deve incluir obrigações vencidas de meses anteriores ainda pendentes?
5. Como representar exceções antes de criar tabela própria?
