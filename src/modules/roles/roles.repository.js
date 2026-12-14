import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/db/drizzle";

export async function listRolesByOrganization(organizationId) {
  return db
    .select()
    .from(schema.roles)
    .where(eq(schema.roles.organizationId, organizationId))
    .orderBy(asc(schema.roles.createdAt), asc(schema.roles.id));
}

export async function findRoleByIdAndOrganization(roleId, organizationId) {
  const [role] = await db
    .select()
    .from(schema.roles)
    .where(
      and(
        eq(schema.roles.id, roleId),
        eq(schema.roles.organizationId, organizationId)
      )
    )
    .limit(1);
  return role || null;
}

export async function findRoleByNameAndOrganization(name, organizationId) {
  const [role] = await db
    .select()
    .from(schema.roles)
    .where(
      and(
        eq(schema.roles.name, name),
        eq(schema.roles.organizationId, organizationId)
      )
    )
    .limit(1);
  return role || null;
}

export async function createRole({ organizationId, name, permissions, isOwner = false }) {
  const [role] = await db
    .insert(schema.roles)
    .values({
      organizationId,
      name,
      permissions,
      isOwner,
    })
    .returning();
  return role;
}

export async function updateRole(roleId, organizationId, { name, permissions }) {
  const [role] = await db
    .update(schema.roles)
    .set({
      name,
      permissions,
    })
    .where(
      and(
        eq(schema.roles.id, roleId),
        eq(schema.roles.organizationId, organizationId)
      )
    )
    .returning();
  return role || null;
}

export async function deleteRole(roleId, organizationId) {
  const [role] = await db
    .delete(schema.roles)
    .where(
      and(
        eq(schema.roles.id, roleId),
        eq(schema.roles.organizationId, organizationId)
      )
    )
    .returning();
  return role || null;
}
