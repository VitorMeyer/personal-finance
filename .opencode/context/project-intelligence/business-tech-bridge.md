<!-- Context: project-intelligence/bridge | Priority: critical | Version: 1.3 | Updated: 2026-06-18 -->

# Business ↔ Tech Bridge

Este arquivo liga as regras do negócio às decisões técnicas. Ele mostra por que cada feature existe, como deve ser implementada e quais trade-offs foram aceitos.

## Quick Reference

- **Purpose**: Traduzir necessidade de negócio em implementação técnica.
- **Update When**: Nova feature, mudança de fluxo, troca de prioridade ou decisão importante.
- **Audience**: Produto, devs e agentes que precisam ligar contexto e execução.

## Core Mapping

| Business Need | Technical Solution | Why This Mapping | Business Value |
|---------------|-------------------|------------------|----------------|
| Lançamento manual rápido | formulário validado + modelo de transação | reduz atrito e cobre casos sem arquivo | captura de dados confiável |
| Importar planilha/PDF | pipeline de upload, parsing e revisão | automação parcial com conferência humana | menos trabalho repetitivo |
| Categorizar gastos, tags e destino | taxonomia persistida + filtros + UI de revisão | dá leitura gerencial e pessoal | análise posterior mais fácil |
| Parcelas, recorrências e assinaturas | expansão de lançamentos e projeção mensal | evita distorção no caixa | orçamento mais realista |
| Contas, cartões, limite e fatura | entidades financeiras separadas + consolidação no dashboard | acompanha a origem do gasto | controle de caixa e crédito |
| Reembolso e transferência associada | transação vinculada por relacionamento de origem | fecha o ciclo do gasto reembolsável | evita dupla contagem |
| Dashboard macro e visão futura | agregações por período + séries para gráfico | prioriza leitura rápida do mês | decisão financeira mais rápida |
| Rotas protegidas e sessão segura | JWT em `httpOnly cookie` + middleware/guards | mantém sessão protegida sem expor token | reduz risco de acesso indevido |
| Isolamento de dados entre usuários | data-access user-scoped + ownership guards | cada usuário só vê seus próprios dados | segurança e privacidade financeira |
| Login e registro com UX consistente | AppShell condicional + forms com Zod validation | experiência unificada com segurança | onboarding sem fricção |
| Proteção contra brute-force | rate limiting in-memory no middleware | proteção imediata sem dependência externa | reduz risco de comprometimento de conta |
| Rastreabilidade de eventos | audit logging com user_id nullable | registro completo incluindo tentativas anônimas | investigação de incidentes e compliance |

## Financial Domain Mapping (Consumo × Obrigação × Caixa)

| Conceito de Negócio | Modelo Técnico | Campos Chave | Quando Usar |
|---------------------|----------------|--------------|-------------|
| Compra/Consumo | `Transaction` | `date`, `amount`, `categoryId` | gráficos de consumo, análise histórica, categorias |
| Obrigação (conta a pagar/receber) | `Obligation` (novo) | `dueDate`, `status`, `amount` | fluxo de compromissos, pendências |
| Obrigação agregada (cartão) | `CreditCardBill` (novo) | `openingDate`, `dueDate`, `paymentDate`, `status` | fatura como unidade de obrigação |
| Fluxo de caixa realizado | campo `paidAt` em `Obligation` | `paidAt` | mês em que dinheiro moveu |
| Fluxo de caixa previsto | `dueDate` em `Obligation` | `dueDate` | projeção/forecast |
| Orçamento mensal | referência a `Obligation` | mês de `paidAt` ou `dueDate` | quanto posso comprometer |
| Impacto financeiro | derivação | consumo + caixa + orçamento | visão consolidada |

### Regras de Derivação

| Cenário | Consumo (transaction.date) | Obrigação | Caixa/Orçamento |
|---------|----------------------------|-----------|-----------------|
| Compra cartão 23/06, fatura paga 28/07 | Junho | CreditCardBill Julho | Julho |
| PIX pago imediato em 15/06 | Junho | Junho (própria transação) | Junho |
| Boleto vencimento 10/07, pago 08/07 | data da compra | Julho (pending→paid) | Julho (paidAt) |
| Boleto vencimento 10/07, pendente | data da compra | Julho (pending) | Julho (previsto) |
| Assinatura recorrente | mês da ocorrência | mês do vencimento | mês do pagamento |

## Feature Mapping Examples

### Feature: Importação de extrato e fatura

**Business Context**:
- User need: subir dados bancários e de cartão sem digitar tudo na mão.
- Business goal: diminuir esforço operacional e acelerar o uso recorrente do app.
- Priority: alta, porque entra no coração da captura de dados.

**Technical Implementation**:
- Solution: upload de arquivo, parser por tipo de origem, normalização dos lançamentos e tela de revisão.
- Architecture: fluxo em etapas com validação, enriquecimento e confirmação antes de persistir.
- Trade-offs: automação total seria mais frágil; revisão manual reduz erro.

**Connection**:
Sem essa feature, o app depende só de inserção manual e perde escala. Com ela, o usuário importa volume e só ajusta o que o sistema não conseguir inferir.

### Feature: Parcelas, recorrências e assinaturas

**Business Context**:
- User need: controlar compras parceladas, despesas recorrentes e assinaturas que afetam o mês.
- Business goal: mostrar o custo real futuro e evitar surpresa no orçamento.
- Priority: alta, porque impacta o caixa e a previsão financeira.

**Technical Implementation**:
- Solution: metadados de recorrência/parcela, geração de ocorrências e vínculo entre lançamentos.
- Architecture: modelo de domínio com evento original + projeções mensais.
- Trade-offs: guardar tudo achatado é simples, mas pior para previsão; o vínculo explícito melhora análise.

**Connection**:
Isso permite enxergar gasto futuro antes do mês abrir e evita que a assinatura pareça um custo isolado sem contexto.

### Feature: Dashboard macro e filtros

**Business Context**:
- User need: ver rápido ganho, despesa, investimento, metas e gasto por categoria.
- Business goal: transformar dados brutos em decisão diária.
- Priority: alta, porque é a camada de valor percebido do produto.

**Technical Implementation**:
- Solution: consultas agregadas por período, séries para gráficos e tabelas com filtros.
- Architecture: leitura otimizada para visualização, com dados consolidados por mês, semana e categoria.
- Trade-offs: calcular tudo em tempo real simplifica a escrita, mas pode piorar performance; agregação pronta ajuda a leitura.

**Connection**:
O dashboard é o motivo pelo qual o usuário entra no app todo dia. Sem ele, o sistema vira apenas um repositório de lançamentos.

### Feature: Multiuser Security e Data Isolation

**Business Context**:
- User need: dados financeiros pessoais e empresariais protegidos contra acesso não autorizado.
- Business goal: confiança do usuário na plataforma para armazenar dados sensíveis.
- Priority: alta, porque é pré-requisito para qualquer funcionalidade que manipule dados.

**Technical Implementation**:
- Solution: JWT auth em httpOnly cookie, data-access user-scoped, ownership guards, login/register com UX consistente.
- Architecture: camada de auth middleware para API routes, server-user para server pages, data-access com overloads backward-compatible.
- Security hardening: CSRF protection, rate limiting in-memory, audit logging com user_id nullable, security headers, .gitignore hardening.
- Trade-offs: migração incremental com LEGACY_ADMIN_USER_ID fallback é mais segura que breaking changes, mas exige limpeza posterior. Rate limiting in-memory é suficiente para MVP single-server mas requer Redis para multi-instância. Audit logging é síncrono no SQLite (aceitável para embedded DB).

**Connection**:
Sem isolamento de dados, o app não pode ser usado por mais de um usuário. A segurança é invisível ao usuário, mas é o que permite que ele confie seus dados financeiros à plataforma. O security hardening (CSRF, rate limiting, audit) protege contra ataques comuns e fornece rastreabilidade para investigação de incidentes.

## Trade-off Decisions

| Situation | Business Priority | Technical Priority | Decision Made | Rationale |
|-----------|-------------------|-------------------|---------------|-----------|
| Entrada manual vs automação total | simplicidade e confiança | menor complexidade de parsing | fluxo híbrido | o usuário corrige o que a importação não entender |
| Dados financeiros pessoais e da empresa juntos | visão unificada | modelo separável por contexto | manter um domínio único com contextos distintos | permite visão consolidada sem perder organização |
| Segurança da sessão | experiência sem fricção | proteção do token | JWT em `httpOnly cookie` | reduz exposição do token e mantém login seguro |
| Painel em tempo real vs agregação prévia | leitura rápida | queries mais previsíveis | agregações por período | melhora experiência e organização do dashboard |
| Migração de data-access para user scoping | isolamento imediato | não quebrar callers existentes | overloads backward-compatible com LEGACY_ADMIN_USER_ID | migração incremental segura, cada subtask atualiza callers isoladamente |
| Layout para páginas de auth | consistência visual | não duplicar providers | AppShell condicional com detecção de pathname | código centralizado, fácil de estender |
| Rate limiting: in-memory vs Redis | proteção imediata | zero dependência externa | Map in-memory com fixed-window | suficiente para MVP single-server, interface abstraída para upgrade |
| Audit logging: Edge vs Node Runtime | rastreabilidade completa | compatibilidade com middleware | logging nos route handlers, não no middleware | Edge Runtime não suporta SQLite/node:crypto |
| Audit user_id: nullable vs obrigatório | eventos anônimos precisam de registro | schema mais simples | user_id nullable | permite LOGIN_FAILED, REGISTER, SECURITY_RATE_LIMITED sem userId válido |

## Common Misalignments

| Misalignment | Warning Signs | Resolution Approach |
|--------------|---------------|---------------------|
| Importação sem revisão | dados errados entrando no dashboard | sempre abrir etapa de conferência antes de salvar |
| Taxonomia fraca de categorias | filtros confusos e relatórios pouco úteis | padronizar categorias, tags e destino do gasto |
| Assinatura não impacta orçamento | mês parece melhor do que realmente está | gerar projeção mensal com base nas recorrências |
| JWT no frontend exposto | risco de vazamento de token | usar `httpOnly cookie` e backend como fonte de verdade |
| Dashboard sem recortes | visual pesado e pouco acionável | priorizar visão mensal, semanal e por categoria |
| Audit logging no middleware | erros de runtime no Edge | logging nos route handlers, não no middleware |
| Rate limiting com banco de dados | latência alta, incompatível com Edge | usar Map in-memory para MVP, Redis para produção multi-instância |

## Stakeholder Communication

Este arquivo ajuda a traduzir entre mundos:

**Para negócio**:
- mostra por que cada recurso existe;
- deixa claro o valor entregue por feature;
- ajuda a priorizar o que entra primeiro.

**Para técnica**:
- explica as restrições reais do usuário;
- mostra o que precisa ser simples, confiável e rápido;
- conecta dívida técnica com impacto de negócio.

## Onboarding Checklist

- [ ] Entender a relação entre manual, importação e revisão.
- [ ] Entender como recorrência, parcela e assinatura afetam o orçamento.
- [ ] Entender como dashboard e filtros geram valor diário.
- [ ] Entender por que a sessão usa JWT em `httpOnly cookie`.
- [ ] Entender quais trade-offs foram aceitos e por quê.
- [ ] Entender o mapeamento: consumo → transaction.date, obrigação → dueDate/status, caixa → paidAt.
- [ ] Entender que cartão usa CreditCardBill como obrigação agregada.
- [ ] Entender que orçamento mensal usa mês de pagamento.

## 📂 Codebase References

- `business-domain.md` - regras de negócio e escopo do produto.
- `technical-domain.md` - stack, padrões e segurança.
- `app/page.tsx` - ponto de entrada atual da experiência.
- `app/layout.tsx` - metadata e idioma base.
- `app/globals.css` - base visual que sustenta o dashboard e a leitura.

## Related Files

- `business-domain.md` - Business needs in detail
- `technical-domain.md` - Technical implementation in detail
- `decisions-log.md` - Decisions made with full context
- `living-notes.md` - Current open questions and issues
- `financial-domain-model.md` - Three-dimension financial model
