import { desc, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";

import { db } from "./db/client.ts";
import { auditLogs } from "./db/schema.ts";

export type AuditAction =
  | "LOGIN"
  | "LOGIN_FAILED"
  | "LOGOUT"
  | "REGISTER"
  | "SESSION_CREATED"
  | "SESSION_DESTROYED"
  | "CREATE"
  | "UPDATE"
  | "DELETE"
  | "SECURITY_CSRF_REJECTED"
  | "SECURITY_RATE_LIMITED";

type AuditContext = {
  action: AuditAction;
  details?: Record<string, unknown>;
  ipAddress?: string | null;
  resourceId?: string | null;
  resourceType?: string | null;
  userAgent?: string | null;
  userId?: string | null;
};

const nowIso = () => new Date().toISOString();

export async function logAuditEvent(context: AuditContext) {
  await db.insert(auditLogs)
    .values({
      id: `audit-${randomUUID()}`,
      userId: context.userId ?? null,
      action: context.action,
      resourceType: context.resourceType ?? null,
      resourceId: context.resourceId ?? null,
      details: context.details ? JSON.stringify(context.details) : null,
      ipAddress: context.ipAddress ?? null,
      userAgent: context.userAgent ?? null,
      createdAt: nowIso(),
    });
}

export async function getAuditLogs(userId: string, limit = 50) {
  return db
    .select()
    .from(auditLogs)
    .where(eq(auditLogs.userId, userId))
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit);
}
