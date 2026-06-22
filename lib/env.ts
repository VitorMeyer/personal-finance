import { z } from "zod";

const envSchema = z.object({
  AUTH_SECRET: z
    .string({ error: "AUTH_SECRET é obrigatório" })
    .min(32, "AUTH_SECRET deve ter pelo menos 32 caracteres"),
  AUTH_SESSION_DAYS: z.coerce.number().int().positive().max(30).default(7),
  DATABASE_URL: z.string({ error: "DATABASE_URL é obrigatório" }).min(1),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export type AppEnv = z.infer<typeof envSchema>;

const formatEnvError = (error: z.ZodError) => {
  const issues = error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
  return `Configuração de ambiente inválida: ${issues.join("; ")}`;
};

export function getEnv(source: NodeJS.ProcessEnv = process.env): AppEnv {
  const parsed = envSchema.safeParse(source);

  if (!parsed.success) {
    throw new Error(formatEnvError(parsed.error));
  }

  return parsed.data;
}

export function getAuthSecret() {
  return getEnv().AUTH_SECRET;
}

export function getAuthSessionDays() {
  return getEnv().AUTH_SESSION_DAYS;
}

export function getDatabaseUrl() {
  return getEnv().DATABASE_URL;
}

export function isProduction() {
  return getEnv().NODE_ENV === "production";
}
