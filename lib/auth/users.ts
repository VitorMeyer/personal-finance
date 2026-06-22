import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";

import { logAuditEvent } from "../audit.ts";
import { db } from "../db/client.ts";
import { users, type DbUser } from "../db/schema.ts";

export type AuthUser = Omit<DbUser, "passwordHash">;

export const normalizeEmail = (email: string) => email.trim().toLocaleLowerCase("pt-BR");

export const toAuthUser = (user: DbUser): AuthUser => ({
  id: user.id,
  email: user.email,
  name: user.name,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

export async function getUserById(id: string): Promise<DbUser | null> {
  const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return user ?? null;
}

export async function getUserByEmail(email: string): Promise<DbUser | null> {
  const [user] = await db.select().from(users).where(eq(users.email, normalizeEmail(email))).limit(1);
  return user ?? null;
}

export async function createUser(data: { email: string; passwordHash: string; name?: string | null }): Promise<AuthUser> {
  const now = new Date().toISOString();
  const id = `user-${randomUUID()}`;

  const [user] = await db
    .insert(users)
    .values({
      id,
      email: normalizeEmail(data.email),
      passwordHash: data.passwordHash,
      name: data.name ?? null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  if (!user) {
    throw new Error("Falha ao criar usuário");
  }

  await logAuditEvent({
    userId: user.id,
    action: "REGISTER",
    resourceType: "user",
    resourceId: user.id,
  });

  return toAuthUser(user);
}
