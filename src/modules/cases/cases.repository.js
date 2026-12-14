import { and, asc, desc, eq, like } from "drizzle-orm";
import { db, schema } from "@/db/drizzle";

export async function listCasesByOrganization(organizationId) {
  return db
    .select({
      id: schema.cases.id,
      organizationId: schema.cases.organizationId,
      clientId: schema.cases.clientId,
      assignedStaffId: schema.cases.assignedStaffId,
      caseNumber: schema.cases.caseNumber,
      caseType: schema.cases.caseType,
      destinationCountry: schema.cases.destinationCountry,
      stage: schema.cases.stage,
      travelDate: schema.cases.travelDate,
      createdAt: schema.cases.createdAt,
      updatedAt: schema.cases.updatedAt,
      clientName: schema.clients.fullName,
      clientPassportExpiry: schema.clients.passportExpiry,
      assignedStaffName: schema.users.name,
    })
    .from(schema.cases)
    .innerJoin(schema.clients, eq(schema.cases.clientId, schema.clients.id))
    .leftJoin(schema.users, eq(schema.cases.assignedStaffId, schema.users.id))
    .where(eq(schema.cases.organizationId, organizationId))
    .orderBy(desc(schema.cases.createdAt), desc(schema.cases.id));
}

export async function listAllChecklistItemsByOrganization(organizationId) {
  return db
    .select()
    .from(schema.caseChecklistItems)
    .where(eq(schema.caseChecklistItems.organizationId, organizationId));
}

export async function listAllBookingsByOrganization(organizationId) {
  return db
    .select()
    .from(schema.bookings)
    .where(eq(schema.bookings.organizationId, organizationId));
}

export async function listAllInvoicesByOrganization(organizationId) {
  return db
    .select()
    .from(schema.invoices)
    .where(eq(schema.invoices.organizationId, organizationId));
}

export async function generateNextCaseNumber(organizationId, year) {
  const prefix = `TRV-${year}-`;
  const existing = await db
    .select({ caseNumber: schema.cases.caseNumber })
    .from(schema.cases)
    .where(
      and(
        eq(schema.cases.organizationId, organizationId),
        like(schema.cases.caseNumber, `${prefix}%`)
      )
    );

  let maxSeq = 0;
  for (const row of existing) {
    const part = row.caseNumber.slice(prefix.length);
    const num = Number.parseInt(part, 10);
    if (Number.isInteger(num) && num > maxSeq) {
      maxSeq = num;
    }
  }

  return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
}

export async function createCaseWithChecklist({
  caseData,
  checklistItems,
  historyEntry,
}) {
  const [createdCase] = await db
    .insert(schema.cases)
    .values(caseData)
    .returning();

  try {
    if (checklistItems.length > 0) {
      await db.insert(schema.caseChecklistItems).values(
        checklistItems.map((item) => ({
          ...item,
          organizationId: createdCase.organizationId,
          caseId: createdCase.id,
        }))
      );
    }

    await db.insert(schema.caseHistory).values({
      ...historyEntry,
      organizationId: createdCase.organizationId,
      caseId: createdCase.id,
    });

    return createdCase;
  } catch (error) {
    await db
      .delete(schema.cases)
      .where(eq(schema.cases.id, createdCase.id))
      .catch(() => {});
    throw error;
  }
}

export async function findCaseByIdAndOrganization(caseId, organizationId) {
  const [row] = await db
    .select()
    .from(schema.cases)
    .where(
      and(
        eq(schema.cases.id, caseId),
        eq(schema.cases.organizationId, organizationId)
      )
    )
    .limit(1);
  return row || null;
}

export async function listChecklistItemsByCase(caseId, organizationId) {
  return db
    .select()
    .from(schema.caseChecklistItems)
    .where(
      and(
        eq(schema.caseChecklistItems.caseId, caseId),
        eq(schema.caseChecklistItems.organizationId, organizationId)
      )
    )
    .orderBy(asc(schema.caseChecklistItems.id));
}

export async function listCaseHistoryByCase(caseId, organizationId) {
  return db
    .select()
    .from(schema.caseHistory)
    .where(
      and(
        eq(schema.caseHistory.caseId, caseId),
        eq(schema.caseHistory.organizationId, organizationId)
      )
    )
    .orderBy(desc(schema.caseHistory.createdAt), desc(schema.caseHistory.id));
}

export async function listBookingsByCase(caseId, organizationId) {
  return db
    .select()
    .from(schema.bookings)
    .where(
      and(
        eq(schema.bookings.caseId, caseId),
        eq(schema.bookings.organizationId, organizationId)
      )
    )
    .orderBy(desc(schema.bookings.createdAt));
}

export async function listInvoicesByCase(caseId, organizationId) {
  return db
    .select()
    .from(schema.invoices)
    .where(
      and(
        eq(schema.invoices.caseId, caseId),
        eq(schema.invoices.organizationId, organizationId)
      )
    )
    .orderBy(desc(schema.invoices.createdAt));
}

export async function updateCaseAndRecordHistory({
  caseId,
  organizationId,
  updates,
  historyEntry,
}) {
  const [updated] = await db
    .update(schema.cases)
    .set({
      ...updates,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(schema.cases.id, caseId),
        eq(schema.cases.organizationId, organizationId)
      )
    )
    .returning();

  if (updated && historyEntry) {
    await db.insert(schema.caseHistory).values({
      ...historyEntry,
      organizationId,
      caseId,
    });
  }

  return updated || null;
}

export async function findChecklistItemById(itemId, caseId, organizationId) {
  const [item] = await db
    .select()
    .from(schema.caseChecklistItems)
    .where(
      and(
        eq(schema.caseChecklistItems.id, itemId),
        eq(schema.caseChecklistItems.caseId, caseId),
        eq(schema.caseChecklistItems.organizationId, organizationId)
      )
    )
    .limit(1);
  return item || null;
}

export async function updateChecklistItem(
  itemId,
  caseId,
  organizationId,
  updates
) {
  const [updated] = await db
    .update(schema.caseChecklistItems)
    .set({
      ...updates,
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
