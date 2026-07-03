# PRD — Obrigações no Orçamento, Metas e Dashboard

## 1. Objetivo

Reorganizar a tela de **Orçamentos e Metas** para separar claramente:

```text
Metas/Caixinhas
Renda do mês
Obrigações: contas a pagar e receber
Categorias de gastos
```

O objetivo principal é transformar o orçamento em uma visão operacional do mês, mostrando não só “quanto posso gastar por categoria”, mas também “o que preciso pagar/receber e quando”.

---

## 2. Problema atual

O sistema já possui categorias de gastos, orçamento mensal, metas/caixinhas, renda planejada, entidade técnica `obligations` e tela de contas a pagar/receber. Porém, a experiência ainda mistura conceitos.

### Problemas percebidos

1. **Renda não tem data clara de entrada**
   - O usuário sabe o valor da renda, mas não sabe quando ela cai.
   - Para fluxo de caixa, a data esperada importa tanto quanto o valor.

2. **Categorias não resolvem obrigações**
   - Categoria responde: “onde gasto?”
   - Obrigação responde: “o que vence quando?”
   - Exemplo: categoria `Moradia` pode ter aluguel, condomínio, luz e internet.

3. **Contas a pagar/receber estão desconectadas do orçamento**
   - O orçamento mensal deveria mostrar os compromissos do mês.
   - Hoje obrigações ficam em uma área separada, menos central.

4. **Dashboard precisa alertar urgência**
   - O usuário deve ver rapidamente o que vence hoje, amanhã, em até 5 dias e no futuro.

---

## 3. Solução proposta

Criar uma camada operacional de **obrigações** dentro da rotina mensal.

Modelo mental:

```text
Renda = conta a receber
Conta fixa = conta a pagar
Financiamento = conta a pagar parcelada
Categoria = agrupador gerencial
Transação = dinheiro realizado
```

### Nova ordem da tela Orçamentos e Metas

```text
┌──────────────────────────────┬──────────────────────────────┐
│ Metas e caixinhas             │ Renda do mês                 │
│ 50% largura                   │ 50% largura                  │
└──────────────────────────────┴──────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│ Obrigações do mês / Contas a pagar e receber                │
│ Table                                                        │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│ Categorias de gastos                                        │
│ Como está hoje, com ajustes de integração                    │
└─────────────────────────────────────────────────────────────┘
```

---

## 4. Princípios de domínio

### 4.1 Categorias

Categorias continuam iguais.

Responsabilidade:

```text
Planejar e analisar gasto por tipo.
```

Exemplo:

```text
Categoria: Moradia
Orçado: R$ 4.000
Realizado: R$ 3.200
```

### 4.2 Obrigações

Obrigação representa compromisso financeiro com data.

Responsabilidade:

```text
Controlar o que vence, o que foi pago/recebido e o que está atrasado.
```

Exemplo:

```text
Aluguel
A pagar
R$ 2.500
Vence 10/07
Categoria: Moradia
Status: pendente
```

### 4.3 Renda

Renda mensal deve virar ou gerar obrigação do tipo `receivable`.

Exemplo:

```text
Salário
A receber
R$ 8.000
Data esperada: 05/07
Recorrente: sim
Status: pendente/recebido
```

### 4.4 Transações

Transação continua sendo o evento realizado.

Quando obrigação for paga/recebida:

```text
Obrigação pendente -> usuário confirma pagamento/recebimento -> sistema cria transação -> obrigação vira paid
```

---

## 5. Modelo de dados proposto

Para menor impacto, evoluir `obligations` em vez de criar entidade paralela.

### 5.1 `obligations`

Campos atuais úteis:

```text
id
userId
transactionId
creditCardBillId
status: pending | paid | canceled
amount
dueDate
paidAt
createdAt
updatedAt
```

Campos novos recomendados:

```text
title
description
categoryId
accountId
context: personal | business
recurrenceJson
installmentJson
source
```

### 5.2 Campos mínimos para fase 1

```text
title
type
amount
dueDate
status
categoryId
accountId
context
paidAt
transactionId
```

### 5.3 Campos fase 2

```text
recurrenceJson
installmentJson
description
source
```

---

## 6. Regras de negócio

### 6.1 Status

```text
pending = ainda não pago/recebido
paid = quitado
canceled = cancelado, não entra nos cálculos
overdue = derivado, não persistido
```

Regra:

```text
overdue = status === pending && dueDate < hoje
```

### 6.2 Tipo

```text
payable = conta a pagar
receivable = conta a receber
```

### 6.3 Renda do mês

Renda deve ser tratada como obrigação `receivable`.

Campos:

```text
title
amount
dueDate = data esperada de entrada
status
recurrenceJson opcional
categoryId opcional
```

### 6.4 Recorrência

Elemento de recorrência na renda deve ser toggle pequeno.

UI:

```text
Recorrente [Switch]
```

Se ligado:

```text
frequency: monthly
interval: 1
dayOfMonth: dia da data esperada
startsAt: mês atual
```

### 6.5 Pagamento/Recebimento de obrigação

Ao pagar/receber:

1. Usuário informa data, conta e valor final.
2. Sistema cria transação.
3. Sistema marca obrigação como `paid`.
4. Sistema vincula `transactionId`.

### 6.6 Cartão de crédito

Manter regra atual:

```text
Compra no cartão não vira obrigação individual.
Fatura é obrigação agregada.
```

---

## 7. Telas impactadas

## 7.1 Dashboard

### Novo componente: `Obrigações urgentes`

Posição sugerida:

- abaixo dos cards principais;
- antes dos gráficos/tabelas extensas;
- foco em ação diária.

### Conteúdo

Tabela ordenada por urgência:

```text
Status visual | Nome | Tipo | Valor | Vencimento | Categoria | Ação
```

Ordenação:

```text
1. vencidas
2. vencem hoje
3. vencem amanhã
4. vencem em até 5 dias
5. demais futuras
```

### Cores conforme `DESIGN.md`

Não usar verde/vermelho/amarelo hardcoded. Usar tokens semânticos sempre que existirem.

Regra visual:

```text
Hoje ou amanhã:
- badge/desenho destructive
- texto/ícone de alerta
- exemplo: bg-destructive/10 text-destructive border-destructive/20

Até 5 dias:
- usar warning semântico se existir
- se não existir token warning, usar muted/accent + label "Em breve"
- ideal: criar token semantic warning no tema

Demais:
- usar primary de forma moderada
- exemplo: bg-primary/10 text-primary border-primary/20
```

Como `DESIGN.md` determina:

- vermelho/destructive só para risco/alerta;
- verde/primary para positivo ou estado OK;
- não depender só de cor;
- usar badge + label + ícone.

### Labels

```text
Atrasada
Hoje
Amanhã
Em até 5 dias
Futura
```

### Exemplo visual

```text
🔴 Hoje       Aluguel       A pagar     - R$ 2.500    10/07    Pagar
🟡 4 dias     Internet      A pagar     - R$ 120      14/07    Pagar
🟢 12 dias    Salário       A receber   + R$ 8.000    22/07    Receber
```

### Empty state

```text
Nenhuma obrigação urgente.
Suas contas do mês estão em dia.
```

---

## 7.2 Orçamentos e Metas

Tela mais impactada.

### Nova estrutura

#### Seção 1: Metas e caixinhas + Renda

Grid desktop:

```text
grid-cols-2
```

Mobile:

```text
stack vertical
```

#### Card: Metas e caixinhas

Ocupa 50%.

Conteúdo:

- metas ativas;
- valor alvo;
- valor acumulado;
- contribuição planejada do mês;
- status.

#### Card: Renda do mês

Ocupa 50%.

Conteúdo:

- lista de rendas esperadas;
- valor;
- data esperada;
- status;
- toggle recorrência pequeno;
- ação `Receber`.

Tabela/card interno:

```text
Nome | Valor | Data esperada | Recorrente | Status
```

Exemplo:

```text
Salário       R$ 8.000    05/07    [on]   Pendente
Cliente XPTO  R$ 3.000    20/07    [off]  Pendente
```

### Seção 2: Obrigações do mês

Nova tabela.

Filtros:

```text
Todas
A pagar
A receber
Atrasadas
Pendentes
Pagas
```

Colunas:

```text
Urgência
Nome
Tipo
Categoria
Valor
Vencimento
Status
Ações
```

Ações:

```text
Pagar / Receber
Editar
Cancelar
```

### Seção 3: Categorias de gastos

Manter como está hoje.

Adicionar integração visual em fase futura:

- mostrar quanto da categoria já está comprometido por obrigações.

Exemplo futuro:

```text
Moradia
Orçado: R$ 4.000
Obrigações: R$ 3.300
Realizado: R$ 2.500
Disponível: R$ 700
```

---

## 7.3 Tela Contas a pagar e receber (`/obligations`)

Deve continuar existindo, mas virar visão completa.

### Alterações

Adicionar:

- botão `Nova obrigação`;
- filtros avançados;
- busca por nome;
- agrupamento por mês;
- status visual por urgência;
- vínculo com categoria/conta.

### Tabela

```text
Urgência | Nome | Tipo | Categoria | Conta | Valor | Vencimento | Pagamento | Status | Ações
```

### Mobile

Cards:

```text
Aluguel
A pagar · Moradia
R$ 2.500
Vence hoje
[Pagar] [Editar]
```

---

## 7.4 Formulário de obrigação

Nova ou ampliada. Deve usar `Sheet` lateral conforme `DESIGN.md`.

Campos:

```text
Nome
Tipo: A pagar / A receber
Valor
Categoria
Conta
Vencimento / Data esperada
Status inicial
Recorrente [Switch]
Observações
```

Se `Recorrente = on`:

```text
Frequência: mensal
Dia base: derivado do vencimento
Data final opcional
```

Fase 2:

```text
Parcelado [Switch]
Total de parcelas
Parcela atual
```

---

## 7.5 Formulário de pagamento/recebimento

Alterar.

Hoje pagamento só pede data.

Novo:

```text
Data de pagamento/recebimento
Conta usada
Valor final
Observação opcional
```

Ao confirmar:

```text
cria transaction
marca obligation como paid
vincula transactionId
```

---

## 7.6 Transações

Pequena alteração.

### Lista

Mostrar vínculo quando transação veio de obrigação:

```text
Pagamento de Aluguel
Origem: Obrigação · Aluguel Julho
```

### Formulário

Evitar confusão entre criar transação realizada e criar obrigação futura.

Sugestão:

```text
Se status = pendente, mostrar aviso:
"Para contas futuras, crie uma obrigação."
```

Ou remover status pendente do formulário de transação em fase futura.

---

## 7.7 Categorias

Sem grande mudança estrutural.

Possível ajuste visual:

- mostrar comprometido por obrigações;
- manter orçamento planejado como fonte gerencial.

Não transformar categoria em obrigação.

---

## 7.8 Faturas de cartão

Manter regra.

Na visão de obrigações, faturas aparecem como obrigações agregadas.

Exemplo:

```text
Fatura Nubank Julho
A pagar
R$ 3.240
Vence 28/07
Categoria: Cartão / múltiplas categorias internas
```

Compras individuais seguem em consumo/categorias.

---

## 8. Fluxos

## 8.1 Criar renda mensal

```mermaid
flowchart TD
  A["Usuário abre Orçamentos e Metas"] --> B["Renda do mês"]
  B --> C["Adicionar renda"]
  C --> D["Informa nome, valor, data esperada"]
  D --> E{"Recorrente?"}
  E -- "Sim" --> F["Salva recurrenceJson mensal"]
  E -- "Não" --> G["Cria obrigação única receivable"]
  F --> H["Gera/mostra renda do mês atual"]
  G --> H
  H --> I["Aparece em Renda e Obrigações"]
```

## 8.2 Receber renda

```mermaid
flowchart TD
  A["Renda pendente"] --> B["Usuário clica Receber"]
  B --> C["Informa data, conta e valor"]
  C --> D["Sistema cria transação income"]
  D --> E["Marca obrigação receivable como paid"]
  E --> F["Atualiza caixa realizado"]
  F --> G["Atualiza orçamento"]
```

## 8.3 Criar conta a pagar

```mermaid
flowchart TD
  A["Usuário clica Nova obrigação"] --> B["Seleciona A pagar"]
  B --> C["Informa nome, valor, categoria, vencimento"]
  C --> D{"Recorrente?"}
  D -- "Sim" --> E["Cria série mensal"]
  D -- "Não" --> F["Cria obrigação única"]
  E --> G["Aparece na tabela de obrigações"]
  F --> G
```

## 8.4 Pagar conta

```mermaid
flowchart TD
  A["Obrigação payable pendente"] --> B["Usuário clica Pagar"]
  B --> C["Confirma data, conta e valor"]
  C --> D["Sistema cria transação expense"]
  D --> E["Vincula transactionId"]
  E --> F["Marca obrigação como paid"]
  F --> G["Atualiza orçamento/cashflow/categoria"]
```

---

## 9. Regras de urgência

Função conceitual:

```text
daysUntilDue = dueDate - today
```

Classificação:

```text
overdue: daysUntilDue < 0
critical: daysUntilDue === 0 || daysUntilDue === 1
warning: daysUntilDue >= 2 && daysUntilDue <= 5
safe: daysUntilDue > 5
paid: status paid
canceled: status canceled
```

Visual:

```text
overdue/critical = destructive
warning = warning token ou badge secondary com label "Em breve"
safe = primary/subtle
paid = primary/success
canceled = muted/outline
```

Importante:

- usar cor + texto;
- usar cor + ícone;
- não depender só de cor.

---

## 10. Critérios de aceite

### Orçamentos e Metas

- [ ] Metas e caixinhas ocupam 50% da largura em desktop.
- [ ] Renda do mês ocupa 50% da largura em desktop.
- [ ] Mobile empilha cards.
- [ ] Renda possui data esperada.
- [ ] Renda possui toggle pequeno de recorrência.
- [ ] Obrigações aparecem abaixo de Metas/Renda.
- [ ] Categorias de gastos continuam abaixo das obrigações.

### Obrigações

- [ ] Usuário consegue criar obrigação a pagar.
- [ ] Usuário consegue criar obrigação a receber.
- [ ] Obrigação possui título, valor, vencimento, tipo, status, categoria.
- [ ] Obrigação pendente pode ser paga/recebida.
- [ ] Pagamento/recebimento cria transação.
- [ ] Obrigação paga recebe `paidAt` e `transactionId`.

### Dashboard

- [ ] Dashboard mostra tabela de obrigações urgentes.
- [ ] Tabela ordena da mais urgente para a mais longa.
- [ ] Hoje/amanhã usam tratamento visual crítico.
- [ ] Até 5 dias usa tratamento de alerta.
- [ ] Demais usam tratamento seguro.
- [ ] Visual respeita `DESIGN.md` e usa tokens semânticos.

### Domínio

- [ ] Atrasado é derivado, não persistido.
- [ ] Cartão continua usando fatura agregada.
- [ ] Categoria não vira obrigação automaticamente.
- [ ] Renda é representada como conta a receber.

---

## 11. Implementação por fases

### Fase 1 — Base operacional

Escopo:

- expandir `obligations`;
- adicionar título/categoria/conta/contexto;
- criar formulário de obrigação;
- inserir tabela de obrigações em Orçamentos e Metas;
- dashboard com obrigações urgentes;
- pagamento cria transação.

Maior valor, menor complexidade.

### Fase 2 — Renda com data e recorrência

Escopo:

- renda vira `receivable`;
- data esperada;
- toggle recorrência;
- geração mensal simples.

### Fase 3 — Recorrência para contas fixas

Escopo:

- aluguel;
- assinatura;
- plano de saúde;
- mensalidade;
- geração de próximas obrigações.

### Fase 4 — Parcelas/financiamentos

Escopo:

- obrigação parcelada;
- total de parcelas;
- parcela atual;
- histórico da série.

---

## 12. Riscos

### Risco 1: duplicidade entre transação e obrigação

Mitigação:

```text
Obrigação pendente não movimenta caixa realizado.
Só ao pagar/receber cria transação.
```

### Risco 2: confundir renda com categoria

Mitigação:

```text
Renda é obrigação receivable.
Categoria é classificação.
```

### Risco 3: cartão duplicar gasto

Mitigação:

```text
Compra individual = consumo.
Fatura = obrigação.
Pagamento da fatura = caixa.
```

### Risco 4: UI ficar complexa

Mitigação:

```text
Orçamentos e Metas usa só obrigações do mês.
Tela /obligations fica para gestão completa.
Dashboard mostra só urgentes.
```

---

## 13. Recomendação final

Modelagem mais coerente e de menor impacto:

```text
Usar obligations como entidade única para contas a pagar e receber.
Modelar renda como obligation type=receivable.
Manter categorias como planejamento/análise.
Pagamento/recebimento sempre gera transaction.
```

Isso conecta:

```text
Dashboard diário
Orçamento mensal
Renda prevista
Contas a pagar
Categorias de gastos
Fluxo de caixa realizado
```
