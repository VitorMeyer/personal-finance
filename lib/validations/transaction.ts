import { z } from "zod";

const moneyInCentsSchema = z.number().int("Valor deve estar em centavos").positive("Valor deve ser positivo");

export const recurrenceSchema = z.object({
  frequency: z.enum(["daily", "weekly", "monthly", "quarterly", "yearly"]),
  interval: z.number().int().positive().optional(),
  startsAt: z.string().min(1),
  endsAt: z.string().optional(),
  occurrences: z.number().int().positive().optional(),
});

export const installmentSchema = z.object({
  current: z.number().int().positive(),
  total: z.number().int().positive(),
  groupId: z.string().optional(),
});

export const reimbursementSchema = z.object({
  status: z.enum(["pending", "partial", "received", "not_reimbursable"]),
  expectedAmount: moneyInCentsSchema.optional(),
  receivedAmount: moneyInCentsSchema.optional(),
  dueDate: z.string().optional(),
  receivedAt: z.string().optional(),
  payer: z.string().optional(),
  linkedTransactionId: z.string().optional(),
});

export const createTransactionSchema = z.object({
  title: z.string().min(1, "Título é obrigatório"),
  description: z.string().optional(),
  category: z.string().min(1, "Categoria é obrigatória"),
  categoryId: z.string().optional(),
  amount: moneyInCentsSchema,
  type: z.enum(["income", "expense"]),
  date: z.string().min(1, "Data é obrigatória"),
  context: z.enum(["personal", "business"]).optional(),
  accountId: z.string().optional(),
  tagIds: z.array(z.string()).optional(),
  recurrence: recurrenceSchema.optional(),
  installment: installmentSchema.optional(),
  reimbursement: reimbursementSchema.optional(),
});

export const updateTransactionSchema = createTransactionSchema.partial();

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;
