import { db, schema } from "@/db/drizzle";

export async function createAuditLog({
  organizationId,
  actorName,
  action,
  details = null,
}) {
  const [log] = await db
    .insert(schema.auditLogs)
    .values({
      organizationId,
      actorName,
      action,
      details,
    })
    .returning();
  return log;
}
