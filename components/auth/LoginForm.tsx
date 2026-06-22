"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { apiFetch } from "@/lib/api-client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { loginSchema } from "@/lib/validations/auth";

type LoginFormProps = {
  nextPath: string;
};

type LoginFieldErrors = Partial<Record<"email" | "password", string>>;

type AuthResponse = {
  success?: boolean;
  error?: string;
  details?: Partial<Record<"email" | "password", string[]>>;
};

const getFirstError = (errors: string[] | undefined) => errors?.[0];

export function LoginForm({ nextPath }: LoginFormProps) {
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
        email: getFirstError(flattened.email),
        password: getFirstError(flattened.password),
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await apiFetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const payload = (await response.json()) as AuthResponse;

      if (!response.ok || !payload.success) {
        setError(payload.error ?? "Não foi possível entrar");
        setFieldErrors({
          email: getFirstError(payload.details?.email),
          password: getFirstError(payload.details?.password),
        });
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
    <Card className="w-full max-w-md border-border/80 shadow-sm">
      <CardHeader className="space-y-3 text-center">
        <div className="mx-auto flex size-11 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground">
          PF
        </div>
        <div className="space-y-1">
          <CardTitle className="text-2xl font-semibold tracking-tight">Entrar</CardTitle>
          <CardDescription>Acesse seu painel financeiro com segurança.</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          {error && (
            <Alert variant="destructive">
              <AlertTitle>Não foi possível entrar</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="login-email">
              Email
            </label>
            <Input
              aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
              aria-invalid={Boolean(fieldErrors.email)}
              autoComplete="email"
              className="min-h-11 px-3 text-sm"
              id="login-email"
              inputMode="email"
              onChange={(event) => setEmail(event.target.value)}
              placeholder="voce@email.com"
              type="email"
              value={email}
            />
            {fieldErrors.email && (
              <p className="text-sm text-destructive" id="login-email-error">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="login-password">
              Senha
            </label>
            <Input
              aria-describedby={fieldErrors.password ? "login-password-error" : undefined}
              aria-invalid={Boolean(fieldErrors.password)}
              autoComplete="current-password"
              className="min-h-11 px-3 text-sm"
              id="login-password"
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Sua senha"
              type="password"
              value={password}
            />
            {fieldErrors.password && (
              <p className="text-sm text-destructive" id="login-password-error">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <Button className="min-h-11 w-full rounded-full text-sm font-semibold" disabled={isSubmitting} type="submit">
            {isSubmitting ? "Entrando..." : "Entrar"}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        Não tem conta?{" "}
        <Button asChild className="h-auto px-1 text-sm" variant="link">
          <Link href={`/register?next=${encodeURIComponent(nextPath)}`}>Criar conta</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
