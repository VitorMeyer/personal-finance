# Diagramas da Plataforma

Diagramas Mermaid para visualizar o banco de dados e os principais fluxos de raciocínio do aplicativo Personal Finance.

## Banco de dados

```mermaid
---
title: Personal Finance - Banco de Dados
config:
  layout: elk
---
erDiagram
    USERS ||--o{ SESSIONS : possui
    USERS ||--o{ ACCOUNTS : possui
    USERS ||--o{ CATEGORIES : possui
    USERS ||--o{ TAGS : possui
    USERS ||--o{ TRANSACTIONS : registra
    USERS ||--o{ IMPORT_BATCHES : importa
    USERS ||--o{ MONTHLY_BUDGETS : planeja
    USERS ||--o{ SAVINGS_GOALS : define
    USERS ||--o{ AUDIT_LOGS : audita

    CATEGORIES ||--o{ CATEGORIES : parent
    CATEGORIES ||--o{ TRANSACTIONS : categoriza
    ACCOUNTS ||--o{ TRANSACTIONS : movimenta
    IMPORT_BATCHES ||--o{ TRANSACTIONS : origina

    TRANSACTIONS ||--o{ TRANSACTION_TAGS : possui
    TAGS ||--o{ TRANSACTION_TAGS : marca

    CATEGORIES ||--o{ MONTHLY_BUDGETS : orca
    ACCOUNTS ||--o{ SAVINGS_GOALS : vincula
    SAVINGS_GOALS ||--o{ SAVINGS_GOAL_CONTRIBUTIONS : recebe

    USERS {
        text id PK
        text email UK
        text password_hash
        text name
        text created_at
        text updated_at
    }

    SESSIONS {
        text id PK
        text user_id FK
        text token_jti UK
        text expires_at
        text created_at
        text revoked_at
    }

    ACCOUNTS {
        text id PK
        text user_id FK
        text name
        enum type
        enum context
        int balance
        text currency
        text institution
        boolean is_active
    }

    CATEGORIES {
        text id PK
        text user_id FK
        text name
        enum kind
        enum context
        text parent_id
        text color
        text icon
    }

    TAGS {
        text id PK
        text user_id FK
        text name
        text color
    }

    TRANSACTIONS {
        text id PK
        text user_id FK
        text title
        text description
        text category
        text category_id
        int amount
        enum type
        text date
        enum context
        text account_id
        text import_batch_id
        text import_source
        text recurrence_json
        text installment_json
        text reimbursement_json
    }

    TRANSACTION_TAGS {
        text transaction_id
        text tag_id
    }

    IMPORT_BATCHES {
        text id PK
        text user_id FK
        text file_name
        text source
        int row_count
        text imported_at
        text statement_metadata_json
    }

    MONTHLY_BUDGETS {
        text id PK
        text user_id FK
        enum context
        int year
        int month
        int total_budget_amount
        text category_id FK
        int planned_amount
        text created_at
        text updated_at
    }

    SAVINGS_GOALS {
        text id PK
        text user_id FK
        enum context
        text name
        int target_amount
        int current_saved_amount
        text due_date
        text linked_account_id FK
        enum status
        text created_at
        text updated_at
    }

    SAVINGS_GOAL_CONTRIBUTIONS {
        text id PK
        text goal_id FK
        enum context
        int year
        int month
        int planned_amount
        int actual_amount
        text created_at
        text updated_at
    }

    AUDIT_LOGS {
        text id PK
        text user_id
        text action
        text resource_type
        text resource_id
        text details
        text ip_address
        text user_agent
        text created_at
    }
```

## Fluxo geral do aplicativo

```mermaid
flowchart TD
    User[Usuário autenticado] --> Auth[requireServerUser / requireAuth]
    Auth --> Pages[Páginas e API Routes]

    Pages --> LoadData[Carrega dados por userId]
    LoadData --> Accounts[getAllAccounts]
    LoadData --> Categories[getAllCategories]
    LoadData --> Tags[getAllTags]
    LoadData --> Transactions[getAllTransactions]
    LoadData --> BudgetPlan[getMonthlyBudgetPlan]

    Accounts --> Dashboard[DashboardView]
    Categories --> Dashboard
    Tags --> Dashboard
    Transactions --> Dashboard
    BudgetPlan --> Dashboard

    Dashboard --> ContextFilter{Contexto selecionado}
    ContextFilter --> Personal[Pessoal]
    ContextFilter --> Business[Empresa]

    Personal --> Reasoning[Cálculos financeiros]
    Business --> Reasoning

    Reasoning --> Balance[Saldo atual]
    Reasoning --> IncomeExpense[Entradas e saídas]
    Reasoning --> BudgetUsage[Orçado vs gasto]
    Reasoning --> Savings[Metas e reservas]
    Reasoning --> Charts[Séries e gráficos]

    Charts --> Cashflow[buildMonthlyCashflowSeries]
    Charts --> BudgetPie[buildBudgetPieData]
    Charts --> Remaining[buildCategoryRemainingData]

    Balance --> UI[Resumo visual]
    IncomeExpense --> UI
    BudgetUsage --> UI
    Savings --> UI
    Cashflow --> UI
    BudgetPie --> UI
    Remaining --> UI

    classDef auth fill:#eef2ff,stroke:#6366f1
    classDef data fill:#ecfeff,stroke:#0891b2
    classDef calc fill:#fef9c3,stroke:#ca8a04
    classDef ui fill:#f0fdf4,stroke:#16a34a

    class Auth auth
    class LoadData,Accounts,Categories,Tags,Transactions,BudgetPlan data
    class Reasoning,Balance,IncomeExpense,BudgetUsage,Savings,Charts,Cashflow,BudgetPie,Remaining calc
    class Dashboard,UI ui
```

## Fluxo de importação CSV

```mermaid
flowchart TD
    Start([Upload CSV]) --> Parse[parseCsv]
    Parse --> Source{Fonte do arquivo}

    Source --> Nubank[mapNubankCsv]
    Source --> Inter[mapInterCsv]
    Source --> Generic[mapGenericCsv]

    Nubank --> Normalize[Normaliza data, descrição e valor]
    Inter --> Normalize
    Generic --> Normalize

    Normalize --> Installment[Detecta parcelamento]
    Installment --> Existing[Busca transações importadas]
    Existing --> Enrich[enrichRows]

    Enrich --> MatchCategory[matchCategory por palavras-chave]
    Enrich --> MatchTags[matchTags por palavras-chave]
    Enrich --> Duplicate[getDuplicateReason]

    MatchCategory --> Review[Linha enriquecida para revisão]
    MatchTags --> Review
    Duplicate --> Review

    Review --> Confirm{Usuário confirma?}
    Confirm -->|Não| Cancel[Cancela importação]
    Confirm -->|Sim| Batch[createImportBatch]

    Batch --> CreateTransactions[createTransaction por linha válida]
    CreateTransactions --> TransactionTags[Insere transaction_tags]
    CreateTransactions --> Audit[logDataMutation]
    TransactionTags --> Done([Transações importadas])
    Audit --> Done

    classDef input fill:#f8fafc,stroke:#64748b
    classDef parse fill:#ecfeff,stroke:#0891b2
    classDef logic fill:#fef9c3,stroke:#ca8a04
    classDef db fill:#f0fdf4,stroke:#16a34a
    classDef stop fill:#fee2e2,stroke:#dc2626

    class Start input
    class Parse,Nubank,Inter,Generic,Normalize parse
    class Installment,Enrich,MatchCategory,MatchTags,Duplicate,Review logic
    class Batch,CreateTransactions,TransactionTags,Audit,Done db
    class Cancel stop
```

## Fluxo de importação PDF Nubank

```mermaid
flowchart TD
    Start([Upload PDF Nubank]) --> ClientValidate{Arquivo .pdf e até 5 MB?}
    ClientValidate -->|Não| ClientBlock[Mostra erro antes do upload]
    ClientValidate -->|Sim| Password[Senha opcional em memória]

    Password --> ParseApi[POST /api/import/parse]
    ParseApi --> ServerValidate{Validação server-side}
    ServerValidate -->|Inválido| ParseError[Erro claro: tamanho, senha, texto vazio ou fonte]
    ServerValidate -->|Válido| Pdfjs[pdfjs-dist legacy extract text]

    Pdfjs --> NubankParser[parseNubankStatementPdf]
    NubankParser --> Metadata[StatementMetadata: período e saldos]
    NubankParser --> Rows[ParsedRow[] source nubank-pdf]

    Rows --> Enrich[enrichRows + deduplicação]
    Metadata --> Classify{Extrato atual da conta?}
    Enrich --> Preview[Preview de movimentações]
    Classify --> PreviewBalance[Preview de saldo: atual, final, diferença]
    Preview --> UserConfirm{Usuário confirma?}
    PreviewBalance --> UserConfirm

    UserConfirm -->|Não| Cancel[Cancela importação]
    UserConfirm -->|Sim| ConfirmApi[POST /api/import/confirm]
    ConfirmApi --> Reclassify[Reavalia regra de extrato atual no servidor]
    Reclassify --> Batch[Cria import_batch com statement_metadata_json sanitizado]
    Batch --> CreateTransactions[Cria transações não duplicadas]
    CreateTransactions --> BalanceDecision{Atualizar saldo?}
    BalanceDecision -->|Atual e opt-in| UpdateBalance[accounts.balance = closingBalanceCents]
    BalanceDecision -->|Antigo, futuro ou fora de ordem| KeepBalance[Saldo permanece; status/warning persistido]
    UpdateBalance --> Done([Importação concluída])
    KeepBalance --> Done

    classDef input fill:#f8fafc,stroke:#64748b
    classDef validate fill:#fef9c3,stroke:#ca8a04
    classDef parse fill:#ecfeff,stroke:#0891b2
    classDef db fill:#f0fdf4,stroke:#16a34a
    classDef stop fill:#fee2e2,stroke:#dc2626

    class Start,Password input
    class ClientValidate,ServerValidate,Classify,Reclassify,BalanceDecision validate
    class ParseApi,Pdfjs,NubankParser,Metadata,Rows,Enrich,Preview,PreviewBalance,ConfirmApi parse
    class Batch,CreateTransactions,UpdateBalance,KeepBalance,Done db
    class ClientBlock,ParseError,Cancel stop
```

## Fluxo de orçamento mensal

```mermaid
flowchart TD
    Page[Dashboard / Settings Budgets] --> Params[context + year + month]
    Params --> API[GET /api/budgets]
    API --> Plan[getMonthlyBudgetPlan]

    Plan --> BudgetRows[monthly_budgets]
    Plan --> Goals[savings_goals]
    Plan --> Contributions[savings_goal_contributions]
    Plan --> Transactions[transactions do mês]
    Plan --> Categories[categories]

    BudgetRows --> Header[Orçamento total do mês]
    BudgetRows --> CategoryBudgets[Orçamento por categoria]

    Transactions --> Spent[Gasto real por categoria]
    Categories --> Spent
    CategoryBudgets --> Spent

    Goals --> SavingsPlan[Metas de reserva]
    Contributions --> SavingsPlan

    Header --> Result[BudgetPlanResult]
    Spent --> Result
    SavingsPlan --> Result

    Result --> UI[Tabelas, cards e gráficos]
    UI --> UserEdit{Usuário altera orçamento?}

    UserEdit -->|Total| UpsertTotal[upsertTotalBudget]
    UserEdit -->|Categoria| UpsertCategory[upsertCategoryBudget]
    UserEdit -->|Meta| UpsertContribution[upsertSavingsGoalContribution]
    UserEdit -->|Copiar mês anterior| CopyPrev[copyPreviousMonthBudget]

    UpsertTotal --> Audit[logDataMutation]
    UpsertCategory --> Audit
    UpsertContribution --> Audit
    CopyPrev --> Audit

    Audit --> Refresh[Recarrega getMonthlyBudgetPlan]
    Refresh --> UI

    classDef api fill:#eef2ff,stroke:#6366f1
    classDef db fill:#ecfeff,stroke:#0891b2
    classDef calc fill:#fef9c3,stroke:#ca8a04
    classDef ui fill:#f0fdf4,stroke:#16a34a

    class API,Plan api
    class BudgetRows,Goals,Contributions,Transactions,Categories db
    class Header,CategoryBudgets,Spent,SavingsPlan,Result calc
    class UI,UserEdit,Refresh ui
```

> Observação: algumas relações são lógicas do domínio e do uso no código. Nem todas estão declaradas como `references()` no schema Drizzle atual.
