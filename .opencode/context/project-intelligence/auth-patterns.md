<!-- Context: project-intelligence/auth-patterns | Priority: critical | Version: 1.1 | Updated: 2026-06-18 -->

# Auth Patterns

Padrões de autenticação e autorização implementados no projeto. Documenta os padrões estabelecidos durante a implementação multiuser-security (subtasks 11-16).

## Quick Reference

- **Purpose**: Documentar padrões de auth para consistência em novas features.
- **Update When**: Novo padrão de auth, mudança em middleware, nova proteção de rota.
- **Audience**: Devs implementando features que acessam dados ou rotas protegidas.

## Pattern Overview

| Pattern | Where Used | Files |
|---------|-----------|-------|
| API Route Auth | Todas as API routes | `lib/auth/middleware.ts` |
| Server Component Auth | Todas as server pages | `lib/auth/server-user.ts` |
| Data-Access User Scoping | Todas as funções de dados | `lib/db/data-access.ts` |
| Ownership Guard | GET by ID, UPDATE, DELETE | `lib/db/data-access.ts` |
| Auth Page Shell | Login, Register | `components/app-shell.tsx` |
| Open Redirect Prevention | Auth redirects | `lib/auth/redirects.ts` |
| CSRF Protection | Mutations via middleware | `lib/auth/csrf.ts`, `middleware.ts` |
| Rate Limiting | Auth endpoints | `lib/rate-limit.ts`, `middleware.ts` |
| Audit Logging | Auth events, data mutations | `lib/audit.ts` |

## API Route Auth Pattern

Todas as API routes que acessam dados devem usar `requireAuth(request)`.

### Standard Pattern

```ts
import { NextRequest, NextResponse } from "next/server";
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

export async function POST(request: NextRequest) {
  let user;
  try {
    user = await requireAuth(request);
  } catch (error) {
    if (error instanceof AuthError) return unauthorizedResponse();
    throw error;
  }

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

### Key Points

- `requireAuth(request)` lança `AuthError` se não autenticado.
- `AuthError` é capturado e retorna `unauthorizedResponse()` (401).
- Outros erros são relançados para o handler de erros do Next.js.
- `user.id` é passado para todas as funções de data-access.

### Files

- `lib/auth/middleware.ts` - AuthError, requireAuth, unauthorizedResponse, forbiddenResponse
- `lib/auth/session.ts` - getCurrentUser, validateSession
- `lib/auth/users.ts` - getUserByEmail, toAuthUser

## Server Component Auth Pattern

Server pages que acessam dados devem usar `requireServerUser(currentPath)`.

### Standard Pattern

```ts
import { requireServerUser } from "@/lib/auth/server-user";
import { getAllResources } from "@/lib/db/data-access";

export const dynamic = "force-dynamic";

export default async function ResourcePage() {
  const user = await requireServerUser("/resources");
  const resources = getAllResources(user.id);

  return <ResourceView resources={resources} />;
}
```

### Key Points

- `requireServerUser(nextPath)` redireciona para `/login?next=...` se não autenticado.
- `nextPath` é usado para redirecionar de volta após login.
- `export const dynamic = "force-dynamic"` é obrigatório em pages com DB access.
- `user.id` é passado para todas as funções de data-access.

### Files

- `lib/auth/server-user.ts` - getServerUser, requireServerUser
- `lib/auth/redirects.ts` - getSafeNextPath

## Data-Access Signature Pattern

Todas as funções em `data-access.ts` aceitam userId como primeiro argumento com fallback backward-compatible.

### Signature Pattern

```ts
// Com userId explícito (padrão novo)
export function getAllAccounts(userId: string): Account[]

// Sem userId (fallback LEGACY_ADMIN_USER_ID - temporário)
export function getAllAccounts(): Account[]
```

### Helper Functions

```ts
// Detecta se primeiro arg é userId ou data
const resolveDataArgs = <T>(userIdOrData: string | T, data?: T) => {
  if (typeof userIdOrData === "string") {
    if (data === undefined) throw new Error("Data payload is required");
    return { userId: userIdOrData, data };
  }
  return { userId: LEGACY_ADMIN_USER_ID, data: userIdOrData };
};

// Detecta se primeiro arg é userId ou id
const resolveIdArgs = (userIdOrId: string, id?: string) => ({
  userId: id ? userIdOrId : LEGACY_ADMIN_USER_ID,
  id: id ?? userIdOrId,
});

// Combinação de id e data
const resolveIdDataArgs = <T>(
  userIdOrId: string,
  idOrData: string | T,
  data?: T,
) => {
  if (typeof idOrData === "string") {
    if (data === undefined) throw new Error("Data payload is required");
    return { userId: userIdOrId, id: idOrData, data };
  }
  return { userId: LEGACY_ADMIN_USER_ID, id: userIdOrId, data: idOrData };
};
```

### Usage Examples

```ts
// GET all - userId como primeiro arg
const accounts = getAllAccounts(user.id);

// CREATE - userId como primeiro arg, data como segundo
const account = createAccount(user.id, { name: "Conta", type: "checking" });

// GET by ID - userId e id como args
const account = getAccountById(user.id, "account-123");

// UPDATE - userId, id e data como args
const updated = updateAccount(user.id, "account-123", { name: "Novo nome" });

// DELETE - userId e id como args
deleteAccount(user.id, "account-123");
```

### Key Points

- `LEGACY_ADMIN_USER_ID` fallback é temporário - remover quando todos os callers migrados.
- Todas as queries SELECT filtram por `eq(table.userId, userId)`.
- Todas as queries INSERT usam `userId` do argumento.
- Todas as queries UPDATE/DELETE verificam ownership via `id + userId`.

### Files

- `lib/db/data-access.ts` - Todas as funções de dados
- `lib/db/schema.ts` - Schema com colunas user_id

## Ownership Guard Pattern

GET by ID, UPDATE e DELETE verificam se o recurso pertence ao usuário.

### Pattern

```ts
export function getAccountById(userIdOrId: string, id?: string): Account | null {
  const { userId, id: accountId } = resolveIdArgs(userIdOrId, id);
  const row = db.select().from(accounts)
    .where(and(eq(accounts.id, accountId), eq(accounts.userId, userId)))
    .get();
  return row ? toAccount(row) : null;
}

export function updateAccount(
  userIdOrId: string,
  idOrData: string | UpdateAccountInput,
  data?: UpdateAccountInput,
) {
  const { userId, id, data: updateData } = resolveIdDataArgs(userIdOrId, idOrData, data);
  const result = db.update(accounts)
    .set({ ...updateData, updatedAt: nowIso() })
    .where(and(eq(accounts.id, id), eq(accounts.userId, userId)))
    .run();
  if (result.changes === 0) return null;
  return getAccountById(userId, id);
}

export function deleteAccount(userIdOrId: string, id?: string): boolean {
  const { userId, id: accountId } = resolveIdArgs(userIdOrId, id);
  const result = db.delete(accounts)
    .where(and(eq(accounts.id, accountId), eq(accounts.userId, userId)))
    .run();
  return result.changes > 0;
}
```

### Key Points

- Queries usam `and(eq(id, ...), eq(userId, ...))` para filtrar.
- Retorna `null` ou `false` se recurso não pertence ao usuário.
- Não lança erro explícito - evita information leakage.

### Indirect Scoping

`savings_goal_contributions` não tem coluna `user_id` - é scoped indiretamente via `savings_goals.userId`:

```ts
export function createSavingsGoalContribution(
  userId: string,
  data: SavingsGoalContributionInput,
) {
  const goal = getSavingsGoalById(userId, data.savingsGoalId);
  if (!goal) throw new Error("Savings goal not found");
  // ... create contribution ...
}
```

## Auth Page Shell Pattern

Páginas de auth (login, register) usam layout diferente sem sidebar.

### Pattern

```tsx
// components/app-shell.tsx
"use client";

import { usePathname } from "next/navigation";

const PUBLIC_AUTH_PATHS = new Set(["/login", "/register"]);

export function AppShell({ children }: Readonly<{ children: React.ReactNode }>) {
  const pathname = usePathname();

  if (PUBLIC_AUTH_PATHS.has(pathname)) {
    return (
      <main className="min-h-screen bg-background text-foreground">
        <div className="flex min-h-screen items-center justify-center p-4">
          {children}
        </div>
      </main>
    );
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>{children}</SidebarInset>
    </SidebarProvider>
  );
}
```

### Key Points

- `usePathname()` detecta rotas públicas de auth.
- Layout de auth: centralizado, sem sidebar, com ThemeToggle.
- Layout de app: sidebar + content area.
- Novas rotas públicas devem ser adicionadas ao `PUBLIC_AUTH_PATHS`.

### Files

- `components/app-shell.tsx` - AppShell component
- `app/layout.tsx` - Root layout que renderiza AppShell

## Open Redirect Prevention

Auth redirects usam `getSafeNextPath()` para prevenir open redirect.

### Pattern

```ts
// lib/auth/redirects.ts
const DEFAULT_AUTH_REDIRECT = "/";

export function getSafeNextPath(value?: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return DEFAULT_AUTH_REDIRECT;
  }

  if (value.startsWith("/login") || value.startsWith("/register")) {
    return DEFAULT_AUTH_REDIRECT;
  }

  return value;
}
```

### Usage

```ts
// app/login/page.tsx
export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = getSafeNextPath(params.next);
  const user = await getServerUser();

  if (user) redirect(nextPath);

  return <LoginForm nextPath={nextPath} />;
}
```

### Key Points

- Paths devem começar com "/" (relative).
- Paths que começam com "//" são rejeitados (evita protocol-relative URLs).
- Paths que começam com "/login" ou "/register" são rejeitados (evita loops).
- Fallback seguro: "/" (dashboard).

## Auth Form Pattern

Formulários de login/register seguem padrão consistente com Zod validation.

### Pattern

```tsx
// components/auth/LoginForm.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { loginSchema } from "@/lib/validations/auth";

type LoginFieldErrors = Partial<Record<"email" | "password", string>>;

export function LoginForm({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setFieldErrors({});

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        email: flattened.email?.[0],
        password: flattened.password?.[0],
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const payload = await response.json();

      if (!response.ok || !payload.success) {
        setError(payload.error ?? "Não foi possível entrar");
        return;
      }

      router.replace(nextPath);
      router.refresh();
    } catch {
      setError("Erro de conexão. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      {/* ... inputs with aria attributes ... */}
      <button disabled={isSubmitting}>
        {isSubmitting ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
```

### Key Points

- Client component com `"use client"`.
- Zod validation no cliente antes do submit.
- Error states: general error + field-specific errors.
- Loading state com `isSubmitting`.
- `router.replace(nextPath)` após sucesso.
- `router.refresh()` para atualizar server components.
- `aria-invalid` e `aria-describedby` para acessibilidade.

### Files

- `components/auth/LoginForm.tsx` - Login form
- `components/auth/RegisterForm.tsx` - Register form
- `lib/validations/auth.ts` - loginSchema, registerSchema

## Rate Limiting Pattern

Endpoints de auth usam rate limiting in-memory no middleware para proteção contra brute-force.

### Pattern

```ts
// lib/rate-limit.ts
type RateLimitConfig = {
  key: string;       // "pathname:clientId"
  limit: number;     // max requests per window
  windowMs: number;  // window duration in ms
};

const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(config: RateLimitConfig, now = Date.now()): RateLimitResult {
  // 1. Prune expired entries
  // 2. If no entry or expired → create new with count=1
  // 3. If count >= limit → return { allowed: false, retryAfterSeconds }
  // 4. Otherwise → increment count, return { allowed: true, remaining }
}

export const getRateLimitKey = (pathname: string, clientId: string) =>
  `${pathname}:${clientId}`;
```

### Middleware Integration

```ts
// middleware.ts
const AUTH_RATE_LIMITS = {
  "/api/auth/login": { limit: 5, windowMs: 60_000 },
  "/api/auth/register": { limit: 3, windowMs: 60_000 },
} as const;

// Before auth check:
if (authRateLimit && request.method === "POST") {
  const result = checkRateLimit({
    key: getRateLimitKey(pathname, getClientAddress(request)),
    limit: authRateLimit.limit,
    windowMs: authRateLimit.windowMs,
  });
  if (!result.allowed) {
    return rateLimitApiResponse(result.retryAfterSeconds); // 429 + Retry-After header
  }
}
```

### Key Points

- Fixed-window rate limiting (60s window).
- IP-based via `x-forwarded-for` ou `x-real-ip`.
- Login: 5 req/min, Register: 3 req/min.
- Retorna 429 com header `Retry-After` em segundos.
- State perde-se em restart (aceitável para MVP).
- Map cleanup a cada request previne memory leak.
- Interface abstraída permite upgrade para Redis no futuro.

### Files

- `lib/rate-limit.ts` - checkRateLimit, getRateLimitKey, resetRateLimitStore
- `middleware.ts` - Integration point

## Audit Logging Pattern

Eventos de segurança e dados são registrados via logAuditEvent() com user_id nullable.

### Pattern

```ts
// lib/audit.ts
export type AuditAction =
  | "LOGIN" | "LOGIN_FAILED" | "LOGOUT" | "REGISTER"
  | "SESSION_CREATED" | "SESSION_DESTROYED"
  | "CREATE" | "UPDATE" | "DELETE"
  | "SECURITY_CSRF_REJECTED" | "SECURITY_RATE_LIMITED";

type AuditContext = {
  action: AuditAction;
  userId?: string | null;      // nullable para eventos anônimos
  resourceType?: string | null;
  resourceId?: string | null;
  details?: Record<string, unknown>;
  ipAddress?: string | null;
  userAgent?: string | null;
};

export function logAuditEvent(context: AuditContext) {
  db.insert(auditLogs).values({
    id: `audit-${randomUUID()}`,
    userId: context.userId ?? null,
    action: context.action,
    // ... other fields
    createdAt: new Date().toISOString(),
  }).run();  // synchronous SQLite write
}
```

### Integration Points

| Location | Events | Context |
|----------|--------|---------|
| `lib/auth/users.ts` | REGISTER | userId from new user |
| `lib/auth/session.ts` | SESSION_CREATED, SESSION_DESTROYED | userId from session |
| `app/api/auth/login/route.ts` | LOGIN, LOGIN_FAILED | IP, user-agent, email |
| `app/api/auth/logout/route.ts` | LOGOUT | IP, user-agent |
| `lib/db/data-access.ts` | CREATE, UPDATE, DELETE | userId, resourceType, resourceId |

### Key Points

- `user_id` é nullable — eventos anônimos (LOGIN_FAILED, REGISTER) não têm userId válido.
- Escrita síncrona no SQLite — aceitável para embedded DB.
- NÃO integrado no middleware — Edge Runtime é incompatível com node:crypto/SQLite.
- IP e user-agent capturados nos route handlers, não no middleware.
- Índice composto `(user_id, created_at)` para queries eficientes.
- getAuditLogs(userId, limit) retorna logs do usuário ordenados por data.

### Files

- `lib/audit.ts` - logAuditEvent, getAuditLogs
- `lib/db/schema.ts` - auditLogs table definition
- `drizzle/0005_create_audit_logs.sql` - migration

## Implementation Checklist

Ao adicionar nova rota ou page protegida:

- [ ] API route: adicionar `requireAuth(request)` com try/catch para AuthError
- [ ] Server page: adicionar `requireServerUser(currentPath)` e `export const dynamic = "force-dynamic"`
- [ ] Data-access: passar `user.id` como primeiro argumento
- [ ] GET by ID: verificar ownership com `and(eq(id, ...), eq(userId, ...))`
- [ ] UPDATE/DELETE: verificar ownership antes de modificar
- [ ] Validation: usar Zod schema para inputs de API
- [ ] Error handling: retornar JSON consistente com status codes corretos
- [ ] Audit: adicionar `logAuditEvent()` em operações de dados (CREATE, UPDATE, DELETE)
- [ ] Rate limiting: considerar para endpoints públicos ou sensíveis

Ao adicionar novo endpoint de auth:

- [ ] Rate limiting: adicionar ao `AUTH_RATE_LIMITS` no middleware se apropriado
- [ ] Audit logging: registrar evento com IP e user-agent no route handler
- [ ] Error responses: usar mensagens consistentes sem expor detalhes internos

## Related Files

- `lib/auth/middleware.ts` - AuthError, requireAuth, unauthorizedResponse, forbiddenResponse
- `lib/auth/server-user.ts` - getServerUser, requireServerUser
- `lib/auth/session.ts` - createSession, validateSession, getCurrentUser
- `lib/auth/redirects.ts` - getSafeNextPath
- `lib/auth/users.ts` - getUserByEmail, toAuthUser, createUser
- `lib/auth/password.ts` - hashPassword, verifyPassword
- `lib/auth/constants.ts` - SESSION_COOKIE_NAME, JWT_SECRET
- `lib/auth/csrf.ts` - CSRF token validation
- `lib/rate-limit.ts` - checkRateLimit, getRateLimitKey
- `lib/audit.ts` - logAuditEvent, getAuditLogs
- `middleware.ts` - Edge middleware with CSRF, rate limiting, auth redirect
- `lib/db/data-access.ts` - Todas as funções de dados user-scoped
- `lib/db/schema.ts` - Drizzle schema com user_id e auditLogs
- `lib/db/client.ts` - Dynamic DB client via Proxy
- `lib/validations/auth.ts` - loginSchema, registerSchema
- `components/app-shell.tsx` - Layout condicional
- `components/auth/LoginForm.tsx` - Login form pattern
- `components/auth/RegisterForm.tsx` - Register form pattern
- `app/login/page.tsx` - Login page
- `app/register/page.tsx` - Register page

## Related Context

- `technical-domain.md` - Stack e arquitetura geral
- `decisions-log.md` - Decisões de auth
- `living-notes.md` - Status do multiuser-security
- `business-tech-bridge.md` - Mapeamento negócio-técnico
