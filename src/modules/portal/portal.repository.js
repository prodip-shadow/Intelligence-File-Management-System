import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db/drizzle";

export async function findOrganizationBySlug(slug) {
  const [org] = await db
    .select()
    .from(schema.organizations)
    .where(eq(schema.organizations.slug, slug))
    .limit(1);
  return org || null;
}

export async function findClientByUserIdAndOrganization(userId, organizationId) {
  const [client] = await db
    .select()
    .from(schema.clients)
    .where(
      and(
        eq(schema.clients.userId, userId),
        eq(schema.clients.organizationId, organizationId)
      )
    )
    .limit(1);
  return client || null;
}

export async function listStaffUserIdsByOrganization(organizationId) {
  const rows = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(
      and(
        eq(schema.users.organizationId, organizationId),
        eq(schema.users.userType, "staff"),
        eq(schema.users.status, "active")
      )
    );
  return rows.map((r) => r.id);
}

export async function createClientUserAndProfile({
  organizationId,
  fullName,
  email,
  phone,
  normalizedPhone,
  passportNumber,
  passportExpiry,
  passwordHash,
}) {
  const [user] = await db
    .insert(schema.users)
    .values({
      organizationId,
      roleId: null,
      userType: "client",
      name: fullName,
      email,
      phone,
      passwordHash,
      status: "active",
      emailVerifiedAt: new Date(),
    })
    .returning();

  try {
    await db.insert(schema.userSettings).values({
      userId: user.id,
      theme: "system",
      language: "en",
      emailNotifications: true,
    });

    const [client] = await db
      .insert(schema.clients)
      .values({
        organizationId,
        userId: user.id,
        fullName,
        phone,
        normalizedPhone,
        passportNumber,
        passportExpiry,
      })
      .returning();

    return { user, client };
  } catch (error) {
    await db
      .delete(schema.users)
      .where(eq(schema.users.id, user.id))
      .catch(() => {});
    throw error;
  }
}

export async function listCasesByClient(clientId, organizationId) {
  return db
    .select()
    .from(schema.cases)
    .where(
      and(
        eq(schema.cases.clientId, clientId),
        eq(schema.cases.organizationId, organizationId)
      )
    )
    .orderBy(desc(schema.cases.createdAt), desc(schema.cases.id));
}

export async function listChecklistItemsByCaseIds(caseIds, organizationId) {
  if (!caseIds || caseIds.length === 0) return [];
  return db
    .select()
    .from(schema.caseChecklistItems)
    .where(
      and(
        eq(schema.caseChecklistItems.organizationId, organizationId),
        inArray(schema.caseChecklistItems.caseId, caseIds)
      )
    )
    .orderBy(asc(schema.caseChecklistItems.id));
}

export async function listCaseHistoryByCaseIds(caseIds, organizationId) {
  if (!caseIds || caseIds.length === 0) return [];
  return db
    .select()
    .from(schema.caseHistory)
    .where(
      and(
        eq(schema.caseHistory.organizationId, organizationId),
        inArray(schema.caseHistory.caseId, caseIds)
      )
    )
    .orderBy(desc(schema.caseHistory.createdAt), desc(schema.caseHistory.id));
}

export async function listBookingsByCaseIds(caseIds, organizationId) {
  if (!caseIds || caseIds.length === 0) return [];
  return db
    .select()
    .from(schema.bookings)
    .where(
      and(
        eq(schema.bookings.organizationId, organizationId),
        inArray(schema.bookings.caseId, caseIds)
      )
    )
    .orderBy(desc(schema.bookings.createdAt));
}

export async function listInvoicesByCaseIds(caseIds, organizationId) {
  if (!caseIds || caseIds.length === 0) return [];
  return db
    .select()
    .from(schema.invoices)
    .where(
      and(
        eq(schema.invoices.organizationId, organizationId),
        inArray(schema.invoices.caseId, caseIds)
      )
    )
    .orderBy(desc(schema.invoices.createdAt));
}

export async function findChecklistItemForClient(
  itemId,
  clientId,
  organizationId
) {
  const [row] = await db
    .select({
      item: schema.caseChecklistItems,
      caseNumber: schema.cases.caseNumber,
    })
    .from(schema.caseChecklistItems)
    .innerJoin(
      schema.cases,
      eq(schema.caseChecklistItems.caseId, schema.cases.id)
    )
    .where(
      and(
        eq(schema.caseChecklistItems.id, itemId),
        eq(schema.caseChecklistItems.organizationId, organizationId),
        eq(schema.cases.clientId, clientId),
        eq(schema.cases.organizationId, organizationId)
      )
    )
    .limit(1);
  return row || null;
}

export async function updateChecklistItemUpload(
  itemId,
  caseId,
  organizationId,
  { fileUrl, detectedMime }
) {
  const [updated] = await db
    .update(schema.caseChecklistItems)
    .set({
      status: "uploaded",
      fileUrl,
      detectedMime,
      rejectionNote: null,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(schema.caseChecklistItems.id, itemId),
        eq(schema.caseChecklistItems.caseId, caseId),
        eq(schema.caseChecklistItems.organizationId, organizationId)
      )
    )
    .returning();
  return updated || null;
}
