import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/db/drizzle";

export async function listStaffByOrganization(organizationId) {
  return db
    .select({
      id: schema.users.id,
      organizationId: schema.users.organizationId,
      roleId: schema.users.roleId,
      name: schema.users.name,
      email: schema.users.email,
      phone: schema.users.phone,
      status: schema.users.status,
      createdAt: schema.users.createdAt,
      roleName: schema.roles.name,
      isOwner: schema.roles.isOwner,
    })
    .from(schema.users)
    .leftJoin(schema.roles, eq(schema.users.roleId, schema.roles.id))
    .where(
      and(
        eq(schema.users.organizationId, organizationId),
        eq(schema.users.userType, "staff")
      )
    )
    .orderBy(asc(schema.users.createdAt), asc(schema.users.id));
}

export async function findStaffByIdAndOrganization(staffId, organizationId) {
  const [row] = await db
    .select({
      id: schema.users.id,
      organizationId: schema.users.organizationId,
      roleId: schema.users.roleId,
      name: schema.users.name,
      email: schema.users.email,
      phone: schema.users.phone,
      status: schema.users.status,
      isOwner: schema.roles.isOwner,
    })
    .from(schema.users)
    .leftJoin(schema.roles, eq(schema.users.roleId, schema.roles.id))
    .where(
      and(
        eq(schema.users.id, staffId),
        eq(schema.users.organizationId, organizationId),
        eq(schema.users.userType, "staff")
      )
    )
    .limit(1);
  return row || null;
}

export async function findUserByEmail(email) {
  const [user] = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1);
  return user || null;
}

export async function createStaffUserWithSettings({
  organizationId,
  roleId,
  name,
  email,
  phone,
  passwordHash,
}) {
  const [user] = await db
    .insert(schema.users)
    .values({
      organizationId,
      roleId,
      userType: "staff",
      name,
      email,
      phone,
      passwordHash,
      status: "active",
      emailVerifiedAt: new Date(),
    })
    .returning({
      id: schema.users.id,
      organizationId: schema.users.organizationId,
      roleId: schema.users.roleId,
      name: schema.users.name,
      email: schema.users.email,
      phone: schema.users.phone,
      status: schema.users.status,
      createdAt: schema.users.createdAt,
    });

  try {
    await db.insert(schema.userSettings).values({
      userId: user.id,
      theme: "system",
      language: "en",
      emailNotifications: true,
    });
  } catch (error) {
    await db
      .delete(schema.users)
      .where(eq(schema.users.id, user.id))
      .catch(() => {});
    throw error;
  }

  return user;
}

export async function updateStaffRole(staffId, organizationId, roleId) {
  const [user] = await db
    .update(schema.users)
    .set({
      roleId,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(schema.users.id, staffId),
        eq(schema.users.organizationId, organizationId),
        eq(schema.users.userType, "staff")
      )
    )
    .returning({
      id: schema.users.id,
      organizationId: schema.users.organizationId,
      roleId: schema.users.roleId,
      name: schema.users.name,
      email: schema.users.email,
      phone: schema.users.phone,
      status: schema.users.status,
      createdAt: schema.users.createdAt,
    });
  return user || null;
}
