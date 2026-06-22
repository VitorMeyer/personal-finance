<!-- Context: project-intelligence/business | Priority: critical | Version: 1.1 | Updated: 2026-06-11 -->

# Business Domain

Aplicação de gestão financeira para pequenos empresários, especialmente MEIs e negócios sem funcionários. O produto reúne finanças da empresa e da pessoa física no mesmo lugar para dar visão real de entradas, saídas, orçamento e investimento.

## Quick Reference

- **Purpose**: Registrar o problema, público e valor do produto.
- **Update When**: Mudança de foco, novas funcionalidades centrais ou pivot.
- **Audience**: Devs, produto e agentes que precisam entender o negócio.

## Project Identity

```
Project Name: Personal Finance
Tagline: Gestão financeira para MEIs e pequenos empresários
Problem Statement: organizar finanças pessoais e do negócio sem planilhas soltas nem sistemas separados
Solution: entrada manual, importação de planilha/PDF, categorização, dashboards e acompanhamento de metas
```

## Target Users

| User Segment | Who They Are | What They Need | Pain Points |
|--------------|--------------|----------------|-------------|
| Primary | MEIs e donos de pequenos negócios | controlar caixa, cartões, contas, categorias e fluxo mensal | usam múltiplas planilhas e perdem a visão consolidada |
| Secondary | Pessoa física do mesmo titular | separar gastos pessoais, reembolsos e metas | mistura finanças pessoais com as da empresa |

## Product Scope

- Lançamento manual de entradas e saídas.
- Importação por planilha, PDF de extrato bancário e fatura.
- Categorização de gastos com descrição, recorrência e parcelamento.
- Cadastro de contas e cartões para acompanhar fatura e limite.
- Cadastro de tipos de gasto, tags e destino do gasto.

## Core Flows

- O usuário entra na plataforma e vê um dashboard com visão macro dos meses, entradas, saídas e investimentos.
- O sistema mostra quanto pode gastar por categoria e por semana.
- O usuário importa arquivos e ajusta categorias, descrições, assinaturas e parcelas.
- O usuário marca reembolsos para refletir a entrada correspondente.
- O usuário filtra dados em tabela por categoria, tag, tipo de gasto e período.

## Value Proposition

**Para o usuário**:
- uma visão única da saúde financeira pessoal e empresarial;
- menos trabalho manual na classificação dos gastos;
- mais controle de orçamento, cartão e recorrência.

**Para o negócio**:
- melhora a retenção ao virar rotina financeira;
- aumenta o valor percebido com dashboards e organização;
- cria base para recursos avançados de previsão e análise.

## Business Rules

- Finanças da empresa e da pessoa física podem coexistir, mas precisam ser separáveis por contexto.
- Gastos podem ter tipo, como PIX, cartão de crédito, investimento ou assinatura.
- Assinaturas devem impactar o orçamento mensal.
- Parcelas e compras recorrentes precisam ser reconhecidas para evitar distorção de caixa.
- Tags como essencial, não essencial e cancelar ajudam na leitura posterior.

## Financial Domain Model (Separation of Concerns)

O app evolui de modelo simples (caderninho) para arquitetura com três dimensões separadas:

### 1. Compras / Consumo
- **Pergunta**: quando o gasto/receita aconteceu?
- **Campo**: `transaction.date`
- **Uso**: gráficos de consumo por dia/mês, hábitos, categorias mais consumidas, análise histórica
- **Exemplo cartão**: compra em 23/06 aparece em junho no gráfico de consumo

### 2. Contas a Pagar / Receber (Obrigações)
- **Pergunta**: o que tenho compromisso de pagar ou receber?
- **Campo**: vencimento/data prevista + status
- **Uso**: fluxo de obrigações, acompanhamento de compromissos
- **Status**: `pending`, `paid`, `canceled` (atrasado = derivado: `pending && dueDate < hoje`)
- **Cartão**: obrigação principal = fatura agregada, não compra individual
- **PIX/boleto**: obrigação = própria transação

### 3. Fluxo de Caixa / Acompanhamento Mensal
- **Pergunta**: em qual mês o dinheiro entrou ou saiu?
- **Campo**: `paidAt` para realizado; data prevista/vencimento para projeção
- **Uso**: orçamento mensal, previsão, acompanhamento de impacto financeiro

### Regra Central
- **Gráfico de consumo** → data da compra (`transaction.date`)
- **Contas a pagar/receber** → vencimento/status
- **Fluxo de caixa** → data de pagamento (`paidAt`) ou data prevista
- **Orçamento mensal** → mês de pagamento/impacto financeiro

### Regra Específica: Cartão de Crédito
- Cartão tem: data de abertura da fatura, vencimento e data de pagamento
- Exemplo: fatura abre 21/06, paga em 28/07
  - Compra em 23/06 → consumo de **junho** (transaction.date)
  - Compra em 23/06 → orçamento de **julho** (mês de pagamento)
- Modelo mental:
  - `Transaction` = o que foi comprado/vendido e quando aconteceu
  - `Obligation` = o que precisa pagar/receber
  - `Cashflow` = quando dinheiro moveu
  - `Budget` = quanto posso comprometer no mês de pagamento
  - `CreditCardBill` = obrigação agregada do cartão

### Regras de Implementação
- Não precisamos migrar dados existentes; banco pode ser reiniciado
- Evitar duplicidade: compra de cartão entra em consumo/categoria pela data da compra
- Fluxo de caixa/orçamento usa fatura/data de pagamento para cartão
- PIX/pagamento imediato impacta consumo, caixa e orçamento no mesmo mês
- Contas pendentes: orçamento/vencimento para projeção; `paidAt` para caixa realizado

## Business Model (if applicable)

```
Revenue Model: a definir
Pricing Strategy: a definir
Unit Economics: a definir
Market Position: software de organização financeira para micro negócios
```

## Key Stakeholders

| Role | Name | Responsibility | Contact |
|------|------|----------------|---------|
| Product Owner | não definido | prioriza regras de negócio e experiência | n/a |
| Tech Lead | não definido | implementação e arquitetura | n/a |
| Business Lead | não definido | escopo e posicionamento | n/a |

## Roadmap Context

**Current Focus**: estruturar o MVP de controle financeiro com importação, categorização e dashboard.
**Next Milestone**: consolidar visão mensal com filtros, metas e reembolsos.
**Long-term Vision**: virar central financeira do pequeno negócio e da vida pessoal do titular.

## Business Constraints

- O fluxo precisa ser simples o bastante para uso diário por quem não tem equipe financeira.
- A importação por arquivo deve suportar ajuste manual depois do upload.
- O dashboard precisa priorizar leitura rápida, não relatórios complexos.
- A lógica deve suportar categorias, tags, recorrência, parcelas e reembolsos sem confundir o usuário.

## Onboarding Checklist

- [ ] Entender que o produto une finanças pessoais e empresariais.
- [ ] Entender o fluxo manual e o fluxo por importação.
- [ ] Entender categorias, tags, assinaturas, parcelas e reembolsos.
- [ ] Entender o dashboard macro e as tabelas com filtros.
- [ ] Entender as restrições de simplicidade e uso diário.
- [ ] Entender as três dimensões: consumo, obrigações e fluxo de caixa.
- [ ] Entender que orçamento usa mês de pagamento, não mês de compra.
- [ ] Entender que cartão usa fatura agregada, não obrigação por compra.

## 📂 Codebase References

- `app/page.tsx` - landing page atual do produto.
- `app/layout.tsx` - identidade visual e idioma base.
- `app/globals.css` - aparência atual do dashboard/hero.

## Related Files

- `technical-domain.md` - How this business need is solved technically
- `business-tech-bridge.md` - Mapping between business and technical
- `decisions-log.md` - Business decisions with context
- `financial-domain-model.md` - Three-dimension financial model
