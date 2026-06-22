# PRD — Contexto Global Empresa/Pessoal no Header

## Problem statement

Hoje o usuário precisa alternar entre **Empresa** e **Pessoal** em várias telas separadas. Isso cria fricção, aumenta chance de confusão e quebra a sensação de que o app tem um contexto financeiro ativo único.

Como o produto mantém **um domínio financeiro unificado com contextos separáveis**, a escolha de contexto deve ser global, clara e persistente.

## User goals

- Escolher se está trabalhando no contexto `Empresa` ou `Pessoal` uma vez no topo do app.
- Navegar entre dashboard, contas, categorias, transações, orçamento e importação sem repetir a escolha de contexto.
- Evitar salvar, importar ou analisar dados no contexto errado.
- Preservar a preferência após navegação e reload.

## Product model

### Global active financial context

- O app possui um contexto financeiro ativo: `business` ou `personal`.
- O contexto ativo representa o recorte operacional atual da aplicação.
- Páginas contextuais leem esse estado global por padrão.
- Controles locais de Empresa/Pessoal deixam de ser o caminho principal de troca.

### Header switch

- O header mostra sempre o controle:

```txt
Empresa   [ switch largo ]   Pessoal
```

- Labels ficam sempre visíveis.
- O estado ativo deve ser evidente visualmente e por acessibilidade.
- O switch segue o design system: shadcn/ui, tokens semânticos, foco visível e alvo mínimo de 44px.

## UX flows

1. Usuário entra no app autenticado.
2. Header mostra o contexto ativo salvo ou `Pessoal` como default.
3. Usuário alterna para `Empresa` no header.
4. Dashboard e demais telas contextuais passam a mostrar dados de empresa.
5. Usuário navega para contas, categorias, orçamento, transações ou importação sem trocar contexto novamente.
6. Ao recarregar a página, a preferência continua aplicada.

## Functional requirements

### Global state

- Criar estado compartilhado tipado como:

```ts
type FinanceContext = "personal" | "business";
```

- Expor hook para consumo pelos client components:

```ts
useFinancialContext()
```

- O hook deve retornar:

```ts
{
  context: FinanceContext;
  setContext: (context: FinanceContext) => void;
}
```

### Persistence

- Persistir a preferência em `localStorage` no MVP.
- Default: `personal` quando não houver valor salvo.
- Ignorar valores inválidos no storage e voltar para `personal`.
- Evolução futura: salvar no perfil do usuário.

### Header integration

- Adicionar o switch no `AppShell` protegido, não nas páginas públicas de auth.
- O switch deve coexistir com sidebar trigger, theme toggle e user menu.
- Em telas pequenas, o controle pode compactar espaçamento, mas não deve ficar escondido em menu secundário.

### Page integration

- Dashboard usa o contexto global para filtros e buscas dependentes de contexto.
- Orçamentos usam o contexto global como aba ativa/fonte de dados.
- Contas e categorias deixam de exigir troca local entre Empresa/Pessoal.
- Transações usam o contexto global como filtro padrão quando aplicável.
- Formulários de criação usam o contexto global como default inicial.
- Importação usa o contexto global como contexto do lote, com indicação clara antes de confirmar.

## Non-goals

- Criar múltiplas empresas.
- Criar visão consolidada Empresa + Pessoal.
- Salvar preferência no backend.
- Mudar schema de dados.
- Criar permissões por contexto.
- Redesenhar sidebar/header por completo.

## Technical requirements

### Likely files

- `components/app-shell.tsx` — inserir switch no header e provider no layout protegido.
- `types/finance.ts` — reaproveitar `FinanceContext` existente.
- Novo componente/hook provável: `components/financial-context-provider.tsx`.
- `components/dashboard/DashboardView.tsx` — substituir estado local por contexto global.
- `components/dashboard/DashboardFilters.tsx` — remover/select de contexto local ou sincronizar com global.
- `components/budgets/BudgetsPageClient.tsx` — trocar tabs locais pelo contexto global.
- `components/accounts/AccountListClient.tsx` — trocar tabs locais pelo contexto global.
- `components/categories/CategoryListClient.tsx` — trocar tabs locais pelo contexto global.
- `components/import/ImportWizard.tsx` — usar contexto global no payload de parse/confirm.
- Forms contextuais podem usar contexto global como default: transação, conta e categoria.

### Data and API

- Nenhuma mudança de schema prevista.
- APIs continuam recebendo `context` quando necessário.
- Client components devem enviar o `context` global atual nas chamadas existentes.

## Acceptance criteria

- Header exibe switch largo `Empresa / Pessoal` em rotas protegidas.
- Alternar o switch muda o contexto usado por telas contextuais sem repetir seleção local.
- Preferência persiste após reload.
- Dashboard respeita o contexto global.
- Orçamentos, contas, categorias, transações e importação usam o contexto global.
- Controles locais duplicados são removidos ou deixam claro que seguem o contexto global.
- Importação mostra o contexto ativo antes de salvar.
- UI segue `DESIGN.md` e usa tokens semânticos.
- `npm run lint`, `npm run build` e `graphify update .` passam após implementação.

## Staged rollout

1. Criar provider/hook com persistência local.
2. Adicionar switch largo no header.
3. Migrar dashboard.
4. Migrar orçamentos, contas e categorias.
5. Migrar transações e importação.
6. Remover controles locais duplicados.
7. Validar lint/build e atualizar graphify.

## Risks

| Risk | Mitigation |
|---|---|
| Tela ainda usa estado local antigo | Buscar todos os usos de tabs/context filters `business`/`personal`. |
| Contexto muda durante formulário aberto | Inicializar defaults pelo contexto global e não sobrescrever campos já editados sem ação do usuário. |
| Importação salva no contexto errado | Mostrar contexto ativo no resumo antes da confirmação. |
| SSR renderiza `personal` antes do storage | Usar default estável e aplicar storage após mount; se necessário, evoluir para cookie. |

## Product decision

A escolha Empresa/Pessoal deixa de ser filtro local e vira **contexto ativo da aplicação**. Isso reduz atrito e combina com a decisão existente de manter finanças pessoais e empresariais no mesmo app, mas separáveis por contexto.
