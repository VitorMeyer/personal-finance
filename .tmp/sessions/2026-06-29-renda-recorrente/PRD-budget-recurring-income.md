# PRD — Renda recorrente no orçamento

## 1. Objetivo
Permitir que renda planejada no orçamento mensal seja marcada como recorrente, para aparecer automaticamente como previsão em meses seguintes.

## 2. Problema
Hoje renda no orçamento é cadastrada mês a mês. Para rendas fixas, como salário, pró-labore, aluguel recebido ou contrato mensal, usuário precisa repetir manualmente todo mês.

## 3. Usuários
- Pessoa física com salário fixo.
- Pessoa PJ com receitas recorrentes.
- Usuário que planeja orçamento futuro com previsibilidade de renda.

## 4. Escopo

### Incluído
- Toggle “Recorrente” ao cadastrar/editar renda planejada no orçamento.
- Renda recorrente deve aparecer nos meses futuros como previsão.
- Valor e categoria da renda devem ser reutilizados.
- Usuário deve conseguir desligar recorrência.
- Indicador visual “Recorrente” na tabela de renda do orçamento.
- Projeções/dashboard devem considerar renda recorrente planejada.

### Fora de escopo
- Recorrência diária/semanal complexa.
- Regras avançadas por quantidade de parcelas.
- Reajuste automático por inflação.
- Geração automática de transações reais.
- Split de renda recorrente entre múltiplas contas.

## 5. Requisitos funcionais

### RF1 — Marcar renda como recorrente
Na tabela “Renda do mês”, cada fonte de renda planejada deve permitir marcar/desmarcar recorrência.

Critérios:
- Toggle visível para rendas planejadas.
- Ao ativar, orçamento salva recorrência mensal.
- Ao desativar, meses futuros deixam de herdar aquela renda.

### RF2 — Herança para meses futuros
Quando usuário abre mês futuro sem orçamento explícito para aquela fonte, sistema deve exibir renda recorrente herdada do mês de origem.

Critérios:
- Junho: Salário R$ 5.000 recorrente.
- Julho: Salário aparece como planejado R$ 5.000.
- Agosto: idem.
- Se julho tiver valor manual alterado, julho usa valor manual.

### RF3 — Override mensal
Usuário pode alterar valor em mês específico sem quebrar recorrência global.

Critérios:
- Junho recorrente R$ 5.000.
- Julho alterado manualmente para R$ 5.500.
- Agosto volta para R$ 5.000, salvo se também alterado.

### RF4 — Indicador visual
Rendas herdadas/recorrentes devem ter badge ou ícone “Recorrente”.

Critérios:
- Fonte recorrente clara na tabela.
- Não depender só de cor.

### RF5 — Persistência
Recorrência deve ser salva no banco.

Sugestão:
- Adicionar `recurrenceJson` em `monthlyBudgets`.
- Reusar tipo `Recurrence`.

### RF6 — API
Endpoint de orçamento deve aceitar dados de recorrência no upsert de renda/categoria.

Critérios:
- `POST /api/budgets` aceita `recurrence`.
- Validação Zod cobre payload.
- Dados retornam no `GET /api/budgets`.

## 6. Requisitos não funcionais
- Sem duplicar linhas reais no banco para todos os meses futuros.
- Cálculo deve ser determinístico.
- Lógica de projeção deve ser testável com funções puras.
- UI deve seguir `DESIGN.md`.
- Sem hardcoded colors; usar tokens semânticos.

## 7. Modelo de dados sugerido

`monthlyBudgets`
- `recurrenceJson text null`

Formato:
```ts
{
  frequency: "monthly",
  interval: 1,
  startsAt: "2026-06-01",
  endsAt?: "2026-12-01"
}
```

## 8. Regras de negócio
- Recorrência vale apenas para `category.kind === "income"` nesta fase.
- Renda recorrente começa no mês do orçamento onde foi ativada.
- Budget explícito do mês tem prioridade sobre recorrência herdada.
- Recorrência cancelada não deve afetar meses anteriores.
- Mês atual mostra valor real recebido separado de valor planejado.

## 9. UX proposta
Na tabela “Renda do mês”:

Colunas:
- Fonte
- Planejado
- Recebido
- Falta entrar
- Progresso
- Status
- Recorrente
- Ações

Controle:
- Toggle pequeno ou botão “Recorrente”.
- Badge “Recorrente” quando ativo/herdado.

Texto auxiliar:
> “Quando ativo, esta renda aparece como previsão nos próximos meses.”

## 10. Critérios de aceite
- Dado salário recorrente em junho, julho mostra salário planejado automaticamente.
- Renda avulsa não aparece em meses futuros.
- Alterar valor em mês futuro cria override só daquele mês.
- Desativar recorrência remove projeções futuras.
- Dashboard planned income usa renda recorrente.
- Testes cobrem herança, override e desativação.

## 11. Riscos
- Confundir renda recorrente do orçamento com transação recorrente real.
  - Mitigação: copy clara: “previsão”, não “lançamento”.
- Duplicidade com “copiar mês anterior”.
  - Mitigação: recorrência automática só quando marcada; copiar mês anterior continua manual.
- Migration em tabela central.
  - Mitigação: nullable, backwards compatible.

## 12. Métricas de sucesso
- Usuário cadastra renda fixa uma vez.
- Meses futuros já mostram renda prevista.
- Menos uso de “copiar mês anterior” para rendas fixas.
- Nenhuma transação real criada indevidamente.
