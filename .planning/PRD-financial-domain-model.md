# PRD — Separação entre Consumo, Obrigações, Fluxo de Caixa e Faturas de Cartão

## 1. Resumo

Evoluir o aplicativo de um modelo simples de registro de transações para um modelo financeiro mais fiel à realidade do usuário, separando:

- **Consumo**: quando compra/receita aconteceu.
- **Contas a pagar/receber**: compromissos financeiros futuros ou pendentes.
- **Fluxo de caixa**: quando dinheiro entra ou sai de fato.
- **Orçamento mensal**: mês em que o dinheiro será comprometido/pago.
- **Fatura de cartão**: obrigação agregada que representa compras feitas no crédito.

Essa mudança permite mostrar gráficos por data da compra sem distorcer o acompanhamento mensal, que deve considerar datas de pagamento, vencimentos, PIX e faturas.

---

## 2. Problema

Hoje `Transaction` representa tudo ao mesmo tempo:

- compra realizada;
- obrigação a pagar/receber;
- pagamento/liquidação;
- impacto no orçamento;
- impacto no caixa.

Isso gera limitações:

- compra no cartão é tratada como paga no momento da compra;
- orçamento pode ser distorcido pelo mês da compra, não pelo mês do pagamento;
- contas a pagar/receber não existem como visão clara;
- fluxo de caixa e consumo ficam misturados;
- pagamento de fatura pode duplicar despesa se não houver regra explícita.

---

## 3. Objetivos

1. Separar claramente consumo, obrigações, caixa, orçamento e fatura de cartão.
2. Permitir gráficos diferentes para perguntas diferentes:
   - “Quando comprei?” → data da compra.
   - “O que preciso pagar/receber?” → vencimento/status.
   - “Quando dinheiro saiu/entrou?” → pagamento/recebimento.
   - “Qual mês será impactado no orçamento?” → data de pagamento prevista/real.
3. Modelar cartão de crédito corretamente:
   - compras entram em fatura;
   - fatura tem abertura, vencimento e pagamento;
   - orçamento considera mês de pagamento da fatura;
   - consumo considera data da compra.
4. Criar base para contas a pagar/receber.

---

## 4. Não objetivos

Nesta fase, não buscamos:

- contabilidade formal completa;
- DRE/competência contábil avançada;
- conciliação bancária automática;
- integração bancária real-time;
- migração de dados existentes;
- preservar banco atual.

Decisão: **banco pode ser reiniciado**.

---

## 5. Conceitos de domínio

### 5.1 Consumo

Pergunta: **quando a compra ou receita aconteceu?**

Fonte:

```text
transaction.date
```

Usado em:

- gráfico de compras por período;
- consumo por categoria;
- análise de hábitos;
- histórico de transações;
- relatórios de comportamento.

Exemplo: compra no cartão em 23/06 aparece como consumo de junho.

### 5.2 Contas a pagar / receber

Pergunta: **o que tenho compromisso de pagar ou receber?**

Fonte:

```text
dueDate
status
paymentDate previsto
```

Status base:

```text
pending
paid
canceled
```

Atrasado deve ser derivado:

```text
pending && dueDate < hoje
```

Tipos:

- despesa pendente = conta a pagar;
- receita pendente = conta a receber;
- fatura de cartão pendente = conta a pagar agregada.

### 5.3 Fluxo de caixa

Pergunta: **quando dinheiro entrou ou saiu?**

Fonte realizada:

```text
paidAt
```

Fonte prevista:

```text
dueDate ou paymentDate
```

Usado em:

- saldo mensal realizado;
- fluxo previsto;
- entradas e saídas efetivas;
- acompanhamento mensal financeiro.

### 5.4 Orçamento mensal

Pergunta: **qual mês será impactado financeiramente?**

Regra:

```text
Orçamento usa mês de pagamento/impacto financeiro.
```

Para PIX/pagamento imediato:

```text
transaction.date = paidAt
```

Para cartão:

```text
budgetMonth = mês da data de pagamento da fatura
```

### 5.5 Fatura de cartão

Fatura é a obrigação financeira agregada do cartão.

Cartão deve ter:

- data de abertura da fatura;
- data de vencimento;
- data de pagamento;
- compras vinculadas;
- status da fatura.

Exemplo:

```text
Fatura abre: 21/06
Pagamento: 28/07
Compra: 23/06
```

Resultado:

```text
Consumo: junho
Orçamento: julho
Fluxo de caixa previsto: julho
Conta a pagar: fatura com vencimento/pagamento em julho
```

---

## 6. Regras de negócio

### 6.1 Regra central

```text
Gráfico de consumo usa data da compra.
Contas a pagar/receber usa vencimento/status.
Fluxo de caixa usa data de pagamento/recebimento.
Orçamento mensal usa data de pagamento/impacto financeiro.
```

### 6.2 Transação comum paga na hora

Exemplo: PIX em 10/06.

```text
transaction.date = 10/06
status = paid
paidAt = 10/06
dueDate = 10/06
```

Impacto:

```text
Consumo: junho
Orçamento: junho
Fluxo de caixa: junho
Contas pendentes: não aparece
```

### 6.3 Transação comum pendente

Exemplo: boleto comprado em 10/06, vence 05/07.

```text
transaction.date = 10/06
status = pending
dueDate = 05/07
paidAt = null
```

Impacto:

```text
Consumo: junho
Contas a pagar: julho
Orçamento previsto: julho
Fluxo de caixa realizado: só quando paidAt existir
```

### 6.4 Receita pendente

Exemplo: serviço feito em junho, cliente paga em julho.

```text
transaction.date = junho
type = income
status = pending
dueDate = julho
```

Impacto:

```text
Consumo/competência comercial: junho
Contas a receber: julho
Orçamento/caixa previsto: julho
Caixa realizado: paidAt
```

### 6.5 Compra no cartão

Exemplo:

```text
Compra: 23/06
Fatura abre: 21/06
Pagamento: 28/07
```

Impacto:

```text
Consumo: junho
Fatura: julho
Orçamento: julho
Fluxo de caixa: julho
```

Compra individual não deve debitar caixa diretamente.

### 6.6 Pagamento de fatura

Quando usuário paga fatura:

1. fatura muda para `paid`;
2. registra `paidAt`;
3. cria ou vincula movimento de caixa;
4. fluxo de caixa considera o pagamento agregado da fatura;
5. compras individuais continuam servindo para consumo/categoria.

Regra anti-duplicidade:

```text
Consumo usa compras individuais.
Caixa usa pagamento da fatura.
Nunca somar ambos no mesmo gráfico financeiro.
```

---

## 7. Requisitos funcionais

### RF01 — Classificar transações por status

Sistema deve permitir transações com:

```text
pending
paid
canceled
```

Critérios:

- `paid` exige data de pagamento;
- `pending` não deve ter `paidAt`;
- `canceled` não deve impactar orçamento nem caixa.

### RF02 — Registrar vencimento e pagamento

Sistema deve permitir:

- data de vencimento;
- data de pagamento;
- visualização de pendências;
- filtro por vencidas;
- filtro por pagas;
- filtro por a pagar/a receber.

### RF03 — Exibir consumo por data da compra

Sistema deve exibir gráficos/listas de consumo usando:

```text
transaction.date
```

Inclui compras no cartão, PIX, boletos, receitas e transações pendentes não canceladas.

### RF04 — Exibir contas a pagar/receber

Sistema deve exibir visão operacional com:

- a pagar;
- a receber;
- atrasadas;
- vencem em breve;
- pagas recentemente.

### RF05 — Exibir fluxo de caixa

Sistema deve exibir:

- caixa realizado por `paidAt`;
- caixa previsto por `dueDate`/`paymentDate`;
- entradas e saídas separadas;
- saldo mensal previsto e realizado.

### RF06 — Criar faturas de cartão

Sistema deve modelar fatura com:

- cartão;
- data de abertura;
- vencimento;
- data prevista de pagamento;
- status;
- total;
- transações vinculadas.

### RF07 — Vincular compras à fatura correta

Ao registrar compra em cartão, sistema deve:

1. identificar cartão;
2. identificar fatura aberta correspondente;
3. vincular compra à fatura;
4. manter compra com data original;
5. usar data da fatura para orçamento/caixa.

### RF08 — Orçamento por mês de pagamento

Sistema deve calcular orçamento mensal assim:

- transações imediatas: mês de `paidAt` ou `date`;
- transações pendentes: mês de `dueDate`;
- cartão: mês da data de pagamento da fatura;
- canceladas: ignorar.

### RF09 — Evitar duplicidade de cartão

Sistema deve garantir:

```text
Compra de cartão não entra como saída de caixa direta se a fatura será paga.
Pagamento da fatura entra como saída de caixa.
Compra individual entra em consumo/categoria.
```

---

## 8. Requisitos não funcionais

- Regras de data devem ser centralizadas em helpers de domínio.
- Cálculos precisam ser testáveis.
- UI deve explicar diferença entre consumo, orçamento e caixa.
- Não criar comportamento implícito sem label.
- Evitar status `overdue` persistido; derivar em tempo real.
- Banco pode ser reiniciado; sem migração obrigatória.

---

## 9. Métricas de sucesso

- Usuário consegue ver compra no mês correto de consumo.
- Usuário consegue ver impacto financeiro no mês correto de pagamento.
- Compra de cartão 23/06 com fatura 28/07 aparece:
  - em junho no consumo;
  - em julho no orçamento/caixa previsto.
- Dashboard não duplica despesas de cartão.
- Contas a pagar/receber mostram pendências reais.
- Orçamento mensal fica alinhado ao dinheiro comprometido no mês.

---

## 10. Riscos

### Risco 1 — Duplicidade de cartão

Mitigação: separar consumo e caixa em funções diferentes.

### Risco 2 — Usuário confundir data da compra com orçamento

Mitigação: labels claros, tooltips e filtros por “consumo” vs “caixa”.

### Risco 3 — Fatura calculada errada

Mitigação: cartão deve ter configuração explícita, permitir editar fatura e testar limites de abertura/fechamento.

### Risco 4 — Orçamento virar ambíguo

Mitigação: definir oficialmente orçamento como “mês de pagamento/impacto financeiro”.

---

## 11. Questões abertas

1. Fatura terá data de fechamento separada da abertura ou será calculada pela próxima abertura?
2. Pagamento de fatura será uma `Transaction` especial ou entidade própria de liquidação?
3. Contas a pagar/receber serão campos em `Transaction` ou tabela `Obligation` separada?
4. Fatura parcialmente paga será suportada agora ou depois?
5. Como tratar parcelamento no cartão: cada parcela vira transação vinculada a faturas diferentes?

---

## 12. Critérios de aceite

### CA01 — Compra no cartão

Dado:

```text
Cartão abre em 21/06
Fatura paga em 28/07
Compra feita em 23/06
```

Então:

```text
Consumo mostra junho.
Orçamento mostra julho.
Fluxo de caixa previsto mostra julho.
Conta a pagar mostra fatura de julho.
```

### CA02 — PIX pago na hora

Dado:

```text
PIX em 10/06
```

Então:

```text
Consumo mostra junho.
Orçamento mostra junho.
Fluxo de caixa mostra junho.
Não aparece como pendente.
```

### CA03 — Conta pendente

Dado:

```text
Despesa criada em 20/06
Vencimento em 05/07
Status pending
```

Então:

```text
Consumo mostra junho.
Conta a pagar mostra julho.
Orçamento previsto mostra julho.
Fluxo realizado não mostra até pagar.
```

### CA04 — Conta atrasada

Dado:

```text
status = pending
dueDate < hoje
```

Então:

```text
Sistema mostra como atrasada sem persistir status overdue.
```

### CA05 — Fatura paga

Dado:

```text
Fatura de julho paga em 28/07
```

Então:

```text
Fluxo de caixa mostra saída em julho.
Compras individuais não duplicam saída de caixa.
Categorias continuam usando compras individuais.
```
