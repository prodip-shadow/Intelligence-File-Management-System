import { NotFoundError, ValidationError } from "@/lib/errors";
import {
  evaluateBookingMargin,
  validateInvoicePayment,
} from "@/lib/intelligence.service";
import { createAuditLog } from "@/modules/audit/audit.repository";
import { findCaseByIdAndOrganization } from "@/modules/cases/cases.repository";
import * as repository from "./finance.repository";
import {
  createBookingSchema,
  createInvoiceSchema,
  recordPaymentSchema,
  updateBookingSchema,
} from "./finance.validation";

function parseOptionalDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new ValidationError("Please provide a valid due date.");
  }
  return date;
}

export async function getFinanceOverviewService(organizationId) {
  const [bookingsList, invoicesList, paymentsList] = await Promise.all([
    repository.listBookingsByOrganization(organizationId),
    repository.listInvoicesByOrganization(organizationId),
    repository.listPaymentsByOrganization(organizationId),
  ]);

  const paymentsByInvoice = new Map();
  for (const p of paymentsList) {
    const list = paymentsByInvoice.get(p.invoiceId) || [];
    list.push(p);
    paymentsByInvoice.set(p.invoiceId, list);
  }

  let totalRevenue = 0;
  let collectedAmount = 0;
  let outstandingDues = 0;

  const invoices = invoicesList.map((inv) => {
    const total = Number(inv.totalAmount || 0);
    const paid = Number(inv.paidAmount || 0);
    const due = Math.max(0, Number((total - paid).toFixed(2)));

    totalRevenue += total;
    collectedAmount += paid;
    outstandingDues += due;

    return {
      ...inv,
      dueAmount: due,
      payments: paymentsByInvoice.get(inv.id) || [],
    };
  });

  let netBookingProfit = 0;
  const bookings = bookingsList.map((b) => {
    const margin = evaluateBookingMargin(b.costAmount, b.sellAmount);
    if (String(b.status || "").toLowerCase() !== "cancelled") {
      netBookingProfit += margin.profit;
    }
    return {
      ...b,
      margin,
    };
  });

  return {
    summary: {
      totalRevenue: Number(totalRevenue.toFixed(2)),
      collectedAmount: Number(collectedAmount.toFixed(2)),
      outstandingDues: Number(outstandingDues.toFixed(2)),
      netBookingProfit: Number(netBookingProfit.toFixed(2)),
    },
    bookings,
    invoices,
    payments: paymentsList,
  };
}

export async function createBookingService(
  { organizationId, actorName },
  input
) {
  const data = createBookingSchema.parse(input);
  const existingCase = await findCaseByIdAndOrganization(
    data.caseId,
    organizationId
  );
  if (!existingCase) {
    throw new NotFoundError("Case not found.");
  }

  const margin = evaluateBookingMargin(data.costAmount, data.sellAmount);

  const booking = await repository.createBooking({
    organizationId,
    caseId: existingCase.id,
    bookingType: data.bookingType,
    provider: data.provider,
    referenceCode: data.referenceCode || null,
    costAmount: data.costAmount.toFixed(2),
    sellAmount: data.sellAmount.toFixed(2),
    status: data.status,
  });

  await createAuditLog({
    organizationId,
    actorName,
    action: "booking.created",
    details: `Added ${data.bookingType} booking (${data.provider}) on case ${existingCase.caseNumber}`,
  });

  return { ...booking, margin };
}

export async function updateBookingService(
  { organizationId, actorName },
  input
) {
  const data = updateBookingSchema.parse(input);
  const existing = await repository.findBookingByIdAndOrganization(
    data.bookingId,
    organizationId
  );
  if (!existing) {
    throw new NotFoundError("Booking not found.");
  }

  const margin = evaluateBookingMargin(data.costAmount, data.sellAmount);

  const updated = await repository.updateBooking(existing.id, organizationId, {
    bookingType: data.bookingType,
    provider: data.provider,
    referenceCode: data.referenceCode || null,
    costAmount: data.costAmount.toFixed(2),
    sellAmount: data.sellAmount.toFixed(2),
    status: data.status,
  });

  await createAuditLog({
    organizationId,
    actorName,
    action: "booking.updated",
    details: `Updated ${data.bookingType} booking #${existing.id} (${data.provider})`,
  });

  return { ...updated, margin };
}

export async function createInvoiceService(
  { organizationId, actorName },
  input
) {
  const data = createInvoiceSchema.parse(input);
  const existingCase = await findCaseByIdAndOrganization(
    data.caseId,
    organizationId
  );
  if (!existingCase) {
    throw new NotFoundError("Case not found.");
  }

  const year = new Date().getFullYear();
  const invoiceNumber = await repository.generateNextInvoiceNumber(
    organizationId,
    year
  );
  const dueDate = parseOptionalDate(data.dueDate);

  const invoice = await repository.createInvoice({
    organizationId,
    caseId: existingCase.id,
    invoiceNumber,
    totalAmount: data.totalAmount.toFixed(2),
    paidAmount: "0.00",
    status: "unpaid",
    dueDate,
  });

  await createAuditLog({
    organizationId,
    actorName,
    action: "invoice.created",
    details: `Issued invoice ${invoiceNumber} for ${data.totalAmount.toFixed(2)} on case ${existingCase.caseNumber}`,
  });

  return invoice;
}

export async function recordPaymentService(
  { organizationId, actorName },
  input
) {
  const data = recordPaymentSchema.parse(input);
  const invoice = await repository.findInvoiceByIdAndOrganization(
    data.invoiceId,
    organizationId
  );
  if (!invoice) {
    throw new NotFoundError("Invoice not found.");
  }

  validateInvoicePayment(invoice.totalAmount, invoice.paidAmount, data.amount);

  const nextPaidAmount = Number(invoice.paidAmount || 0) + data.amount;
  const totalAmount = Number(invoice.totalAmount || 0);
  const nextStatus =
    nextPaidAmount >= totalAmount - 0.005 ? "paid" : "partial";

  const result = await repository.recordPaymentTransaction({
    organizationId,
    invoiceId: invoice.id,
    amount: data.amount,
    method: data.method,
    reference: data.reference,
    recordedByName: actorName,
    nextPaidAmount,
    nextStatus,
  });

  await createAuditLog({
    organizationId,
    actorName,
    action: "payment.recorded",
    details: `Recorded ${data.amount.toFixed(2)} (${data.method}) on invoice ${invoice.invoiceNumber}`,
  });

  return result;
}
