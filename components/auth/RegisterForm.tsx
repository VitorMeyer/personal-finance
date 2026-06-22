"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { apiFetch } from "@/lib/api-client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { registerSchema } from "@/lib/validations/auth";

type RegisterFormProps = {
  nextPath: string;
};

type RegisterFieldErrors = Partial<Record<"email" | "password" | "name", string>>;

type AuthResponse = {
  success?: boolean;
  error?: string;
  details?: Partial<Record<"email" | "password" | "name", string[]>>;
};

const getFirstError = (errors: string[] | undefined) => errors?.[0];

export function RegisterForm({ nextPath }: RegisterFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setFieldErrors({});

    const parsed = registerSchema.safeParse({ email, password, name: name || undefined });
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        email: getFirstError(flattened.email),
        password: getFirstError(flattened.password),
        name: getFirstError(flattened.name),
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await apiFetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const payload = (await response.json()) as AuthResponse;

      if (!response.ok || !payload.success) {
        setError(payload.error ?? "Não foi possível criar sua conta");
        setFieldErrors({
          email: getFirstError(payload.details?.email),
          password: getFirstError(payload.details?.password),
          name: getFirstError(payload.details?.name),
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
          <CardTitle className="text-2xl font-semibold tracking-tight">Criar conta</CardTitle>
          <CardDescription>Proteja seus dados financeiros com uma conta própria.</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          {error && (
            <Alert variant="destructive">
              <AlertTitle>Não foi possível criar a conta</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="register-name">
              Nome <span className="text-muted-foreground">(opcional)</span>
            </label>
            <Input
              aria-describedby={fieldErrors.name ? "register-name-error" : undefined}
              aria-invalid={Boolean(fieldErrors.name)}
              autoComplete="name"
              className="min-h-11 px-3 text-sm"
              id="register-name"
              onChange={(event) => setName(event.target.value)}
              placeholder="Seu nome"
              type="text"
              value={name}
            />
            {fieldErrors.name && (
              <p className="text-sm text-destructive" id="register-name-error">
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="register-email">
              Email
            </label>
            <Input
              aria-describedby={fieldErrors.email ? "register-email-error" : undefined}
              aria-invalid={Boolean(fieldErrors.email)}
              autoComplete="email"
              className="min-h-11 px-3 text-sm"
              id="register-email"
              inputMode="email"
              onChange={(event) => setEmail(event.target.value)}
              placeholder="voce@email.com"
              type="email"
              value={email}
            />
            {fieldErrors.email && (
              <p className="text-sm text-destructive" id="register-email-error">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="register-password">
              Senha
            </label>
            <Input
              aria-describedby={fieldErrors.password ? "register-password-error" : undefined}
              aria-invalid={Boolean(fieldErrors.password)}
              autoComplete="new-password"
              className="min-h-11 px-3 text-sm"
              id="register-password"
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Mínimo de 8 caracteres"
              type="password"
              value={password}
            />
            {fieldErrors.password && (
              <p className="text-sm text-destructive" id="register-password-error">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <Button className="min-h-11 w-full rounded-full text-sm font-semibold" disabled={isSubmitting} type="submit">
            {isSubmitting ? "Criando conta..." : "Criar conta"}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        Já tem conta?{" "}
        <Button asChild className="h-auto px-1 text-sm" variant="link">
          <Link href={`/login?next=${encodeURIComponent(nextPath)}`}>Entrar</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
