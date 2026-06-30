import { z } from "zod";
import { TEXT_LIMITS } from "./limits.ts";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Email inválido")
  .max(TEXT_LIMITS.EMAIL_MAX_LENGTH, `Email deve ter no máximo ${TEXT_LIMITS.EMAIL_MAX_LENGTH} caracteres`);
const passwordSchema = z
  .string()
  .min(8, "Senha deve ter pelo menos 8 caracteres")
  .max(TEXT_LIMITS.PASSWORD_MAX_LENGTH, `Senha deve ter no máximo ${TEXT_LIMITS.PASSWORD_MAX_LENGTH} caracteres`);

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  name: z
    .string()
    .trim()
    .min(1, "Nome não pode ser vazio")
    .max(TEXT_LIMITS.USER_NAME_MAX_LENGTH, `Nome deve ter no máximo ${TEXT_LIMITS.USER_NAME_MAX_LENGTH} caracteres`)
    .optional(),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, "Senha é obrigatória")
    .max(TEXT_LIMITS.PASSWORD_MAX_LENGTH, `Senha deve ter no máximo ${TEXT_LIMITS.PASSWORD_MAX_LENGTH} caracteres`),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
