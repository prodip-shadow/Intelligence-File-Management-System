import { and, desc, eq, inArray, like } from "drizzle-orm";
import { db, schema } from "@/db/drizzle";

export async function listBookingsByOrganization(organizationId) {
  return db
    .select({
      id: schema.bookings.id,
      organizationId: schema.bookings.organizationId,
      caseId: schema.bookings.caseId,
      bookingType: schema.bookings.bookingType,
      provider: schema.bookings.provider,
      referenceCode: schema.bookings.referenceCode,
      costAmount: schema.bookings.costAmount,
      sellAmount: schema.bookings.sellAmount,
      status: schema.bookings.status,
      createdAt: schema.bookings.createdAt,
      updatedAt: schema.bookings.updatedAt,
      caseNumber: schema.cases.caseNumber,
      clientName: schema.clients.fullName,
    })
    .from(schema.bookings)
    .innerJoin(schema.cases, eq(schema.bookings.caseId, schema.cases.id))
    .innerJoin(schema.clients, eq(schema.cases.clientId, schema.clients.id))
    .where(eq(schema.bookings.organizationId, organizationId))
    .orderBy(desc(schema.bookings.createdAt), desc(schema.bookings.id));
}

export async function findBookingByIdAndOrganization(bookingId, organizationId) {
  const [booking] = await db
    .select()
    .from(schema.bookings)
    .where(
      and(
        eq(schema.bookings.id, bookingId),
        eq(schema.bookings.organizationId, organizationId)
      )
    )
    .limit(1);
  return booking || null;
}

export async function createBooking(data) {
  const [booking] = await db.insert(schema.bookings).values(data).returning();
  return booking;
}

export async function updateBooking(bookingId, organizationId, data) {
  const [booking] = await db
    .update(schema.bookings)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(schema.bookings.id, bookingId),
        eq(schema.bookings.organizationId, organizationId)
      )
    )
    .returning();
  return booking || null;
}

export async function listInvoicesByOrganization(organizationId) {
  return db
    .select({
      id: schema.invoices.id,
      organizationId: schema.invoices.organizationId,
      caseId: schema.invoices.caseId,
      invoiceNumber: schema.invoices.invoiceNumber,
      totalAmount: schema.invoices.totalAmount,
      paidAmount: schema.invoices.paidAmount,
      status: schema.invoices.status,
      dueDate: schema.invoices.dueDate,
      createdAt: schema.invoices.createdAt,
      updatedAt: schema.invoices.updatedAt,
      caseNumber: schema.cases.caseNumber,
      caseType: schema.cases.caseType,
      destinationCountry: schema.cases.destinationCountry,
      clientName: schema.clients.fullName,
      clientPhone: schema.clients.phone,
    })
    .from(schema.invoices)
    .innerJoin(schema.cases, eq(schema.invoices.caseId, schema.cases.id))
    .innerJoin(schema.clients, eq(schema.cases.clientId, schema.clients.id))
    .where(eq(schema.invoices.organizationId, organizationId))
    .orderBy(desc(schema.invoices.createdAt), desc(schema.invoices.id));
}

export async function findInvoiceByIdAndOrganization(invoiceId, organizationId) {
  const [invoice] = await db
    .select()
    .from(schema.invoices)
    .where(
      and(
        eq(schema.invoices.id, invoiceId),
        eq(schema.invoices.organizationId, organizationId)
      )
    )
    .limit(1);
  return invoice || null;
}

export async function generateNextInvoiceNumber(organizationId, year) {
  const prefix = `INV-${year}-`;
  const existing = await db
    .select({ invoiceNumber: schema.invoices.invoiceNumber })
    .from(schema.invoices)
    .where(
      and(
        eq(schema.invoices.organizationId, organizationId),
        like(schema.invoices.invoiceNumber, `${prefix}%`)
      )
    );

  let maxSeq = 0;
  for (const row of existing) {
    const part = row.invoiceNumber.slice(prefix.length);
    const num = Number.parseInt(part, 10);
    if (Number.isInteger(num) && num > maxSeq) {
      maxSeq = num;
    }
  }

  return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
}

export async function createInvoice(data) {
  const [invoice] = await db.insert(schema.invoices).values(data).returning();
  return invoice;
}

export async function listPaymentsByOrganization(organizationId) {
  return db
    .select()
    .from(schema.payments)
    .where(eq(schema.payments.organizationId, organizationId))
    .orderBy(desc(schema.payments.paidAt), desc(schema.payments.id));
}

export async function listPaymentsByInvoiceIds(invoiceIds, organizationId) {
  if (!invoiceIds || invoiceIds.length === 0) return [];
  return db
    .select()
    .from(schema.payments)
    .where(
      and(
        eq(schema.payments.organizationId, organizationId),
        inArray(schema.payments.invoiceId, invoiceIds)
      )
    )
    .orderBy(desc(schema.payments.paidAt), desc(schema.payments.id));
}

export async function recordPaymentTransaction({
  organizationId,
  invoiceId,
  amount,
  method,
  reference,
  recordedByName,
  nextPaidAmount,
  nextStatus,
}) {
  const [payment] = await db
    .insert(schema.payments)
    .values({
      organizationId,
      invoiceId,
      amount: amount.toFixed(2),
      method,
      reference: reference || null,
      recordedByName,
      paidAt: new Date(),
    })
    .returning();

  try {
    const [updatedInvoice] = await db
      .update(schema.invoices)
      .set({
        paidAmount: nextPaidAmount.toFixed(2),
        status: nextStatus,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(schema.invoices.id, invoiceId),
          eq(schema.invoices.organizationId, organizationId)
        )
      )
      .returning();

    return { payment, invoice: updatedInvoice };
  } catch (error) {
    await db
      .delete(schema.payments)
      .where(eq(schema.payments.id, payment.id))
      .catch(() => {});
    throw error;
  }
}
