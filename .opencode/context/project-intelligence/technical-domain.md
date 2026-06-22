<!-- Context: project-intelligence/technical | Priority: critical | Version: 1.8 | Updated: 2026-06-18 -->

# Technical Domain

Aplicação Next.js com App Router, TypeScript estrito e Drizzle ORM. O estado atual ainda usa SQLite via `better-sqlite3` + SQLCipher, mas o caminho de produção planejado migra para PostgreSQL via Docker Compose. Padrão server-first com autenticação JWT em httpOnly cookie, data-access layer user-scoped e API routes protegidas por middleware de auth.

## Quick Reference

- **Purpose**: Registrar o stack e os padrões técnicos que os agentes devem seguir.
- **Update When**: Mudança de stack, nova estrutura de pasta, entrada de API, banco ou regra de segurança.
- **Audience**: Devs e agentes gerando código neste repositório.

## Primary Stack

| Layer | Technology | Version | Rationale |
|-------|-----------|---------|-----------|
| Framework | Next.js | latest | App Router, rotas e layout nativos.
| UI | React | latest | Componentização simples e compatível com Next.
| Language | TypeScript | latest | Tipagem forte e manutenção segura.
| Styling | CSS global | n/a | Estilo direto em `app/globals.css`.
| Lint | ESLint + eslint-config-next | latest | Regras padrão do Next e TS.
| Database (current) | SQLite via better-sqlite3 + SQLCipher | latest | Implementado para caminho local/single-server.
| Database (target) | PostgreSQL via Docker Compose | 16+ | Caminho planejado para deploy multiuser e backup operacional maduro.
| ORM | Drizzle | latest | Type-safe queries, migrations, schema-first.
| Validation | Zod | latest | Schema validation para API inputs e forms.
| Password | bcryptjs | latest | Password hashing seguro.

## Architecture Pattern

Tipo: monólito com App Router, camada de dados e autenticação.
Padrão: server components + API routes + data-access layer user-scoped.
Motivo: mantém simplicidade enquanto suporta multiuser isolation.

### Key Layers

```
app/                          # Pages e layouts (server components)
├── api/                      # API routes (route.ts)
│   ├── auth/                 # Login, register, logout
│   └── [resource]/           # CRUD routes protegidos
├── (pages)/                  # Server pages com requireServerUser()

lib/
├── auth/                     # Auth system
│   ├── middleware.ts          # requireAuth(), AuthError, unauthorizedResponse()
│   ├── server-user.ts        # getServerUser(), requireServerUser()
│   ├── session.ts            # JWT session management
│   ├── redirects.ts          # getSafeNextPath() - open redirect prevention
│   ├── csrf.ts               # CSRF token validation
│   └── users.ts              # User lookup e password verification
├── db/                       # Database layer
│   ├── schema.ts             # Drizzle schema com user_id em todas as tabelas
│   ├── data-access.ts        # Funções de dados user-scoped
│   ├── client.ts             # Database connection (Proxy-based dynamic singleton)
│   └── converters.ts         # Row → Type converters
├── rate-limit.ts             # In-memory fixed-window rate limiting
├── audit.ts                  # Audit logging (logAuditEvent, getAuditLogs)
└── validations/              # Zod schemas
    ├── auth.ts               # loginSchema, registerSchema
    └── [resource].ts         # Resource-specific schemas

middleware.ts                  # Edge middleware: CSRF + rate limiting + auth redirect

components/
├── app-shell.tsx             # Layout condicional (sidebar vs auth pages)
├── auth/                     # Login/Register form components
└── ui/                       # Shadcn/ui components
```

### Key Points

- `app/layout.tsx` centraliza metadata e renderiza AppShell.
- `lib/db/data-access.ts` (~1000 linhas) é o coração do data layer.
- `lib/auth/middleware.ts` protege todas as API routes.
- `lib/auth/server-user.ts` protege todas as server pages.
- `drizzle/` contém migrations SQL atuais do SQLite; serão regeneradas para PostgreSQL na migração.

## API Pattern

Todas as API routes seguem padrão consistente com autenticação obrigatória.

### Auth Pattern (API Routes)

```ts
import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";

export async function GET(request: NextRequest) {
  let user;
  try {
    user = await requireAuth(request);
  } catch (error) {
    if (error instanceof AuthError) return unauthorizedResponse();
    throw error;
  }

  const data = getAllResources(user.id);
  return NextResponse.json(data);
}
```

### Server Component Pattern

```ts
import { requireServerUser } from "@/lib/auth/server-user";

export default async function Page() {
  const user = await requireServerUser("/current-path");
  const data = getAllResources(user.id);
  return <View data={data} />;
}
```

### Validation Pattern

```ts
import { createResourceSchema } from "@/lib/validations/resource";

export async function POST(request: NextRequest) {
  // ... auth check ...
  const body = await request.json();
  const parsed = createResourceSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const resource = createResource(user.id, parsed.data);
  return NextResponse.json(resource, { status: 201 });
}
```

## Data Access Pattern

Todas as funções em `data-access.ts` aceitam userId como primeiro argumento com fallback backward-compatible.

### Signature Pattern

```ts
// Com userId explícito (padrão novo)
getAllAccounts(userId: string): Account[]

// Sem userId (fallback LEGACY_ADMIN_USER_ID - temporário)
getAllAccounts(): Account[]
```

### Ownership Guard Pattern

```ts
// GET by ID verifica ownership
export function getAccountById(userIdOrId: string, id?: string): Account | null {
  const { userId, id: accountId } = resolveIdArgs(userIdOrId, id);
  const row = db.select().from(accounts)
    .where(and(eq(accounts.id, accountId), eq(accounts.userId, userId)))
    .get();
  return row ? toAccount(row) : null;
}

// UPDATE/DELETE verifica ownership antes de modificar
export function updateAccount(userIdOrId: string, idOrData: string | UpdateAccountInput, data?: UpdateAccountInput) {
  const { userId, id, data: updateData } = resolveIdDataArgs(userIdOrId, idOrData, data);
  // ... update with userId filter ...
}
```

### Helper Functions

- `resolveDataArgs(userIdOrData, data?)` - Detecta se primeiro arg é userId ou data
- `resolveIdArgs(userIdOrId, id?)` - Detecta se primeiro arg é userId ou id
- `resolveIdDataArgs(userIdOrId, idOrData, data?)` - Combinação de id e data

## Component Pattern

Componentes seguem funções exportadas, props tipadas e markup sem intermediários desnecessários.

### Auth Page Shell Pattern

```tsx
// components/app-shell.tsx
const PUBLIC_AUTH_PATHS = new Set(["/login", "/register"]);

export function AppShell({ children }) {
  const pathname = usePathname();

  if (PUBLIC_AUTH_PATHS.has(pathname)) {
    return <AuthLayout>{children}</AuthLayout>;
  }

  return <AppLayout>{children}</AppLayout>;
}
```

### Auth Form Pattern

```tsx
// components/auth/LoginForm.tsx
export function LoginForm({ nextPath }: { nextPath: string }) {
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      return;
    }
    // ... API call with error handling ...
  };
}
```

## Styling Pattern

O sistema visual atual é guiado por tokens em `:root` no `app/globals.css`. Cores, espaçamento e sombra ficam centralizados em variáveis CSS para manter consistência.

### Key Points

- `--background`, `--foreground`, `--muted`, `--card` e `--accent` definem o tema base.
- `body` recebe tipografia padrão com `Arial, Helvetica, sans-serif`.
- `.page` centraliza o conteúdo com flexbox e padding responsivo.
- `.hero` usa borda suave, sombra e raio grande para aparência de cartão.
- O breakpoint móvel ajusta padding e radius em `max-width: 640px`.

## Naming Conventions

| Type | Convention | Example |
|------|-----------|---------|
| Files | kebab-case para arquivos próprios; nomes fixos do Next quando exigidos | `user-card.tsx`, `page.tsx` |
| Components | PascalCase | `UserCard` |
| Functions | camelCase | `getUserData` |
| Database | snake_case | `user_transactions` |
| Auth helpers | verb prefix | `requireAuth`, `getServerUser` |

## Code Standards

- TypeScript em `strict` sempre ligado.
- Preferir componentes funcionais e server components por padrão.
- Evitar `any` e transformar dados de entrada antes de usar.
- Manter estilos locais simples e previsíveis no `globals.css`.
- Seguir as regras do ESLint do Next sem exceções pontuais sem motivo.
- Usar Zod para validação de todas as entradas de API.
- Usar Drizzle query builder (não raw SQL) para todas as queries.

## Security Requirements

### Implemented

- JWT em `httpOnly cookie` com sessão gerenciada pelo backend.
- Todas as API routes protegidas por `requireAuth(request)`.
- Todas as server pages protegidas por `requireServerUser(currentPath)`.
- Data-access layer filtra por userId em todas as queries SELECT.
- Ownership verification em GET by ID, UPDATE e DELETE.
- Open redirect prevention via `getSafeNextPath()`.
- Password hashing com bcryptjs.
- Zod validation em todas as entradas de API.
- Logout e user menu com session revocation (subtask 17).
- Security headers via Next.js config (subtask 18).
- CSRF protection em mutations via middleware (subtask 19).
- Rate limiting in-memory para auth endpoints: login 5/min, register 3/min (subtask 20).
- Audit logging com user_id nullable para eventos anônimos (subtask 21).
- Sensitive file cleanup e .gitignore hardening (subtask 22).
- Database encryption support via SQLCipher key hook in `lib/db/client.ts` (subtask 24).

### Planned (subtasks restantes)

- PostgreSQL + Docker architecture decision (subtask 25)
- Docker/PostgreSQL infrastructure (subtask 26)
- Drizzle/PostgreSQL dependency, schema, client and async data-access migration (subtasks 27-32)
- PostgreSQL test infrastructure and security tests (subtask 33)
- PostgreSQL backup/restore via `pg_dump`/`pg_restore` (subtask 34)
- Final Docker/build/lint/test validation (subtask 35)

### Database Encryption Pattern

- `DATABASE_ENCRYPTION_KEY` enables SQLCipher mode; `DATABASE_ENCRYPTION_ENABLED=true` requires the key explicitly.
- `lib/db/client.ts` applies `PRAGMA key` immediately after opening `better-sqlite3`, before `journal_mode`, `foreign_keys`, Drizzle or any query.
- SQLCipher builds are verified with `PRAGMA cipher_version`; non-SQLCipher `better-sqlite3` builds fail fast when encryption is enabled.
- Local setup uses `npm run db:setup:sqlcipher`, which builds SQLCipher amalgamation under `.tmp/sqlcipher-build/` and reinstalls `better-sqlite3` from source.
- Direct `drizzle-kit migrate`/`push` cannot set `PRAGMA key`; encrypted DB migrations should use an application-controlled connection or custom migration runner.
- This pattern is retained as historical/local SQLite work. The forward production path supersedes it with PostgreSQL deployment, transport security, host/disk encryption as appropriate, and encrypted `pg_dump` backup procedures.

### PostgreSQL Migration Pattern (Planned)

- Use `DATABASE_URL` for PostgreSQL connections; do not log connection strings.
- Prefer preserving domain types initially: string IDs, ISO date strings, integer cents, and user-scoped indexes.
- Convert DB access from synchronous `.get()`/`.all()`/`.run()` to async/await across auth, audit, data-access, API routes and server pages.
- Keep auth/session model initially; do not adopt Supabase Auth/RLS in the same migration.
- Use Docker Compose for local app + PostgreSQL and `pg_dump`/`pg_restore` for backup/restore.

### Edge Runtime Constraints

O middleware Next.js roda no Edge Runtime, que não suporta node:crypto nem acesso direto ao SQLite/PostgreSQL. Por isso:
- CSRF validation usa Web Crypto API (SubtleCrypto), não node:crypto.
- Rate limiting usa Map in-memory, não banco de dados.
- Audit logging NÃO é integrado no middleware — eventos de middleware são logged apenas nos route handlers.

### Legacy Considerations

- `LEGACY_ADMIN_USER_ID` fallback ativo em data-access - remover quando todos os callers confirmarem migração.
- Middleware Next.js recomenda migração para proxy convention (warning não-crítico).

## Database Schema

Todas as tabelas têm coluna `user_id` para isolation multiuser.

### Indexes (8 composite indexes)

```sql
-- accounts(user_id, context)
-- transactions(user_id, date)
-- transactions(user_id, context, date)
-- categories(user_id, kind)
-- tags(user_id, name)
-- monthly_budgets(user_id, context, year, month)
-- savings_goals(user_id, context)
-- import_batches(user_id, imported_at)
```

### Indirect Scoping

`savings_goal_contributions` não tem `user_id` - é scoped indiretamente via `savings_goals.userId`.

## Development Environment

| Task | Command |
|------|---------|
| Run local | `npm run dev` |
| Build | `npm run build` |
| Start | `npm run start` |
| Lint | `npm run lint` |
| Test | `npm test` |
| Type check | `npx tsc --noEmit` |
| DB migrations | `npx drizzle-kit push` |

## Test Infrastructure Patterns

### Dynamic DB Client (Current SQLite Path)

O DB client usa Proxy para reabrir conexão quando DB_PATH muda. Isso permite isolamento entre suites de teste:

```ts
// lib/db/client.ts - cada suite define DB_PATH diferente
process.env.DB_PATH = path.join(dir, `test-${process.pid}.db`);
// Proxy detecta mudança e recria conexão automaticamente
```

### WAL/SHM Cleanup

SQLite em modo WAL cria artefatos `-wal` e `-shm` além do `.db`. Test utils devem limpar todos:

```ts
// lib/auth/test-utils.ts
rmSync(dbPath, { force: true });
rmSync(`${dbPath}-wal`, { force: true });
rmSync(`${dbPath}-shm`, { force: true });
```

### ESM Import Extensions

Imports locais em `data-access.ts` precisam de extensão `.ts` explícita para funcionar com Node test runner:

```ts
// Correto
import { db } from "./client.ts";
import { accounts } from "./schema.ts";

// Incorreto (quebra no Node test runner)
import { db } from "./client";
import { accounts } from "./schema";
```

## Build Configuration

```ts
// next.config.ts
const nextConfig = {
  serverExternalPackages: ["better-sqlite3"],
};

// Pages com DB precisam de:
export const dynamic = "force-dynamic";
```

## 📂 Codebase References

- `package.json` - scripts e dependências reais do projeto.
- `next.config.ts` - configuração Next com serverExternalPackages.
- `tsconfig.json` - TypeScript strict e alias `@/*`.
- `eslint.config.mjs` - regras ESLint do Next e exclusões.
- `app/layout.tsx` - AppShell wrapper e metadata.
- `lib/db/schema.ts` - Drizzle schema com user_id e indexes.
- `lib/db/data-access.ts` - Data layer user-scoped.
- `lib/auth/middleware.ts` - requireAuth, AuthError, unauthorizedResponse.
- `lib/auth/server-user.ts` - getServerUser, requireServerUser.
- `lib/auth/redirects.ts` - getSafeNextPath.
- `lib/auth/session.ts` - JWT session management.
- `components/app-shell.tsx` - Layout condicional.
- `components/auth/LoginForm.tsx` - Login form pattern.
- `components/auth/RegisterForm.tsx` - Register form pattern.
- `app/globals.css` - tokens visuais, layout e responsividade.
- `financial-domain-model.md` - modelo financeiro com três dimensões.

## Related Files

- `business-domain.md` - contexto de negócio que motiva esta base técnica.
- `business-tech-bridge.md` - ponte entre necessidade e implementação.
- `decisions-log.md` - histórico de decisões técnicas.
- `auth-patterns.md` - padrões de autenticação detalhados.
- `financial-domain-model.md` - modelo financeiro com três dimensões.
