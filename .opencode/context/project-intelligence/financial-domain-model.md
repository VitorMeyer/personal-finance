<!-- Context: project-intelligence/financial-domain-model | Priority: critical | Version: 1.0 | Updated: 2026-06-22 -->

# Financial Domain Model

Modelo conceitual que separa consumo, obrigações e fluxo de caixa. Define como cada dimensão é usada no app e quais regras governam cada view do dashboard.

## Quick Reference

- **Purpose**: Documentar as três dimensões do modelo financeiro e suas regras.
- **Update When**: Nova regra de negócio, mudança em como gráficos/orçamento calculam, nova entidade financeira.
- **Audience**: Produto, devs e agentes que implementam features financeiras.

## Three Dimensions

### 1. Compras / Consumo

**Pergunta**: quando o gasto/receita aconteceu?

**Campo principal**: `transaction.date`

**Usado em**:
- Gráficos de consumo por dia/mês/ano
- Análise de hábitos de consumo
- Categorias mais consumidas
- Análise histórica de gastos
- Rankings de gasto por período

**Regra**: sempre usa data da compra, independente de quando o dinheiro sai.

**Exemplo**:
- Compra no cartão em 23/06 → aparece em **junho** no gráfico de consumo
- Mesmo que a fatura seja paga em julho

### 2. Contas a Pagar / Receber (Obrigações)

**Pergunta**: o que tenho compromisso de pagar ou receber?

**Campos principais**: `dueDate`, `status`, `amount`

**Status possíveis**:
- `pending`: compromisso existe, não pago
- `paid`: compromisso quitado
- `canceled`: compromisso cancelado

**Atrasado (derivado)**: `status === 'pending' && dueDate < hoje`

**Usado em**:
- Lista de compromissos pendentes
- Fluxo de obrigações futuras
- Alertas de vencimento
- Análise de compromissos por período

**Regras por tipo de pagamento**:

| Tipo | Obrigação | Exemplo |
|------|-----------|---------|
| Cartão de crédito | Fatura agregada (`CreditCardBill`) | Compras de junho → fatura que vence em julho |
| PIX (pagamento imediato) | Própria transação | Transação = obrigação = caixa no mesmo mês |
| Boleto | Transação com `dueDate` | Boleto vence 10/07 → obrigação de julho |
| Transferência | Transação | Mesma lógica de PIX |

### 3. Fluxo de Caixa / Acompanhamento Mensal

**Pergunta**: em qual mês o dinheiro entrou ou saiu?

**Campo principal**:
- **Realizado**: `paidAt` (quando dinheiro efetivamente moveu)
- **Previsto**: `dueDate` (quando dinheiro deve mover)

**Usado em**:
- Orçamento mensal (quanto posso comprometer)
- Fluxo de caixa realizado vs previsto
- Acompanhamento de impacto financeiro por mês
- Previsão de saldo futuro

**Regra**: orçamento usa mês de pagamento, não mês de compra.

**Exemplo**:
- Compra cartão 23/06, fatura paga 28/07 → orçamento de **julho**
- PIX pago 15/06 → orçamento de **junho**
- Boleto vencimento 10/07, pago 08/07 → orçamento de **julho** (paidAt)

## CreditCardBill (Obrigação Agregada)

Cartão de crédito não trata cada compra como obrigação isolada. A fatura é a unidade de compromisso.

### Campos

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `openingDate` | Date | Quando a fatura abre |
| `dueDate` | Date | Vencimento da fatura |
| `paymentDate` | Date? | Quando foi efetivamente paga (null se pendente) |
| `status` | Enum | `pending`, `paid`, `canceled` |
| `amount` | Integer | Total da fatura em centavos |
| `cardId` | FK | Referência ao cartão |
| `userId` | FK | Dono da fatura |

### Regras de Geração

1. Fatura abre na `openingDate` do cartão
2. Compras feitas entre `openingDate` e próxima `openingDate` entram na fatura
3. Fatura fecha e vira obrigação com `dueDate`
4. Quando paga, `paymentDate` é preenchido e status muda para `paid`

### Exemplo Prático

```
Cartão: abre dia 21, vence dia 28 do mês seguinte

Compras:
- 23/06: R$ 100 (consumo de JUNHO)
- 28/06: R$ 200 (consumo de JUNHO)
- 05/07: R$ 150 (consumo de JULHO)

Fatura:
- openingDate: 21/06
- dueDate: 28/07
- amount: R$ 300 (compras de 21/06 a 20/07)
- status: pending

Quando paga em 28/07:
- paymentDate: 28/07
- status: paid
- orçamento impactado: JULHO
```

## Derivation Rules Summary

| Cenário | Consumo (transaction.date) | Obrigação | Caixa/Orçamento |
|---------|----------------------------|-----------|-----------------|
| Compra cartão 23/06, fatura paga 28/07 | Junho | CreditCardBill Julho | Julho |
| PIX pago imediato em 15/06 | Junho | Junho (própria transação) | Junho |
| Boleto vencimento 10/07, pago 08/07 | data da compra | Julho (pending→paid) | Julho (paidAt) |
| Boleto vencimento 10/07, pendente | data da compra | Julho (pending) | Julho (previsto) |
| Assinatura recorrente | mês da ocorrência | mês do vencimento | mês do pagamento |
| Receita PIX imediata | data recebimento | data recebimento | data recebimento |
| Reembolso | data do reembolso | data do reembolso | data do reembolso |

## Implementation Notes

### Próximos Passos Técnicos

1. Definir schema Drizzle para `Obligation` e `CreditCardBill`
2. Refatorar `data-access.ts` para suportar queries por dimensão
3. Atualizar dashboard para consultar dimensão correta por view
4. Implementar geração automática de `CreditCardBill` ao fechar fatura
5. Migrar lógica de orçamento para usar `paidAt`/`dueDate`

### Regras de Dados

- `Transaction` sempre tem `date` (quando aconteceu)
- `Obligation` sempre tem `dueDate` e `status`
- `CreditCardBill` agrega múltiplas `Transaction` de cartão
- `paidAt` só é preenchido quando status muda para `paid`
- Atrasado é derivado, não campo persistido

### Não Fazer

- ❌ Não criar obrigação individual para cada compra de cartão
- ❌ Não usar `transaction.date` para orçamento mensal
- ❌ Não misturar dimensões em uma mesma query de dashboard
- ❌ Não persistir "atrasado" como status (é derivado)

## Migration Strategy

- Banco pode ser reiniciado (não preservar dados antigos)
- Não há necessidade de migração de dados existentes
- Novas tabelas podem ser criadas do zero
- Schema pode ser redesenhado sem restrições de compatibilidade

## Codebase References

- `lib/db/schema.ts` - schema atual (será expandido)
- `lib/db/data-access.ts` - data layer (será refatorado)
- `business-domain.md` - regras de negócio
- `business-tech-bridge.md` - mapeamento técnico
- `decisions-log.md` - decisões registradas

## Related Files

- `business-domain.md` - regras de negócio que motivam este modelo
- `business-tech-bridge.md` - como conceitos viram implementação
- `decisions-log.md` - decisões de separação conceitual
- `technical-domain.md` - stack e padrões técnicos
