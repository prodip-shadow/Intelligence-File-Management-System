import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db/drizzle";

export async function listClientsByOrganization(organizationId) {
  return db
    .select()
    .from(schema.clients)
    .where(eq(schema.clients.organizationId, organizationId))
    .orderBy(desc(schema.clients.createdAt), desc(schema.clients.id));
}

export async function findClientByIdAndOrganization(clientId, organizationId) {
  const [client] = await db
    .select()
    .from(schema.clients)
    .where(
      and(
        eq(schema.clients.id, clientId),
        eq(schema.clients.organizationId, organizationId)
      )
    )
    .limit(1);
  return client || null;
}

export async function createClient(data) {
  const [client] = await db.insert(schema.clients).values(data).returning();
  return client;
}

export async function updateClient(clientId, organizationId, data) {
  const [client] = await db
    .update(schema.clients)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(schema.clients.id, clientId),
        eq(schema.clients.organizationId, organizationId)
      )
    )
    .returning();
  return client || null;
}
