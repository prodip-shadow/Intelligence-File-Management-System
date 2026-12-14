import { and, eq, lte, ne, or, sql } from "drizzle-orm";
import { db, schema } from "@/db/drizzle";
import { ValidationError } from "@/lib/errors";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const CONFIRMED_BOOKING_STATUSES = new Set(["confirmed", "active", "issued", "ticketed"]);
const TERMINAL_CASE_STAGES = new Set(["approved", "rejected"]);

/**
 * Feature 1: Deterministic Visa Readiness & Rejection Risk Score (0-100%).
 */
export function calculateVisaReadiness({
  caseData,
  client,
  checklistItems = [],
  bookings = [],
  invoices = [],
}) {
  const risks = [];

  // a) IATA 180-day passport validity from travelDate (or today if travelDate is null)
  const referenceDate = caseData?.travelDate ? new Date(caseData.travelDate) : new Date();
  const expiryDate = client?.passportExpiry ? new Date(client.passportExpiry) : null;
  let daysRemaining = null;
  let passportScore = 0;

  if (!expiryDate || Number.isNaN(expiryDate.getTime())) {
    risks.push("Passport expiry date is missing.");
  } else {
    daysRemaining = Math.floor((expiryDate.getTime() - referenceDate.getTime()) / MS_PER_DAY);
    if (daysRemaining < 0) {
      risks.push("Passport is expired relative to the travel date.");
    } else if (daysRemaining < 180) {
      risks.push(
        `Passport validity (${daysRemaining} days) is under the 180-day IATA requirement.`
      );
    } else {
      passportScore = 30;
    }
  }

  // b) Mandatory checklist items verified percentage (40 points)
  const mandatoryItems = checklistItems.filter((item) => item.isMandatory !== false);
  const totalMandatory = mandatoryItems.length;
  const verifiedCount = mandatoryItems.filter(
    (item) => String(item.status || "").toLowerCase() === "verified"
  ).length;
  const verifiedPercent =
    totalMandatory > 0 ? Math.round((verifiedCount / totalMandatory) * 100) : 0;

  let checklistScore = 0;
  if (totalMandatory === 0) {
    risks.push("No mandatory checklist items configured.");
  } else {
    checklistScore = Math.round((verifiedCount / totalMandatory) * 40);
    if (verifiedCount < totalMandatory) {
      risks.push(
        `${totalMandatory - verifiedCount} mandatory document(s) still awaiting verification.`
      );
    }
  }

  // c) Confirmed/active booking presence (15 points)
  const hasConfirmedBooking = bookings.some((booking) =>
    CONFIRMED_BOOKING_STATUSES.has(String(booking.status || "").toLowerCase())
  );
  const bookingScore = hasConfirmedBooking ? 15 : 0;
  if (!hasConfirmedBooking) {
    risks.push("No confirmed flight or hotel booking attached to this case.");
  }

  // d) Invoice payment status (15 points)
  let paymentScore = 15;
  let totalDue = 0;
  let totalPaid = 0;

  if (invoices.length === 0) {
    paymentScore = 10;
    risks.push("No invoice has been issued yet.");
  } else {
    for (const inv of invoices) {
      const total = Number(inv.totalAmount || 0);
      const paid = Number(inv.paidAmount || 0);
      totalPaid += paid;
      totalDue += Math.max(0, total - paid);
    }
    totalDue = Number(totalDue.toFixed(2));

    if (totalDue > 0.01) {
      if (totalPaid > 0) {
        paymentScore = 7;
        risks.push(`Partial payment only: ${totalDue.toFixed(2)} balance remains unpaid.`);
      } else {
        paymentScore = 0;
        risks.push(`Invoice is unpaid (${totalDue.toFixed(2)} due).`);
      }
    }
  }

  const score = Math.max(
    0,
    Math.min(100, passportScore + checklistScore + bookingScore + paymentScore)
  );
  const level = score >= 80 ? "Ready" : score >= 50 ? "Moderate" : "At Risk";

  return {
    score,
    level,
    risks,
    breakdown: {
      passport: { score: passportScore, max: 30, daysRemaining },
      checklist: {
        score: checklistScore,
        max: 40,
        verifiedCount,
        totalMandatory,
        verifiedPercent,
      },
      booking: { score: bookingScore, max: 15, hasConfirmedBooking },
      payment: { score: paymentScore, max: 15, totalDue },
    },
  };
}

/**
 * Feature 2: Binary Magic-Byte File Inspector (PDF, JPEG, PNG).
 */
export function inspectFileMagicBytes(input) {
  let buffer = null;
  if (Buffer.isBuffer(input)) {
    buffer = input;
  } else if (input instanceof Uint8Array) {
    buffer = Buffer.from(input.buffer, input.byteOffset, input.byteLength);
  }

  if (!buffer || buffer.length < 4) {
    return { valid: false, detectedMime: null, extension: null };
  }

  // PDF: %PDF- -> 25 50 44 46 2D
  if (
    buffer.length >= 5 &&
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  ) {
    return { valid: true, detectedMime: "application/pdf", extension: "pdf" };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { valid: true, detectedMime: "image/jpeg", extension: "jpg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { valid: true, detectedMime: "image/png", extension: "png" };
  }

  return { valid: false, detectedMime: null, extension: null };
}

/**
 * Feature 3: Smart Operational Insights Panel (scoped strictly by organizationId).
 */
export async function getOperationalInsights(organizationId) {
  const now = new Date();
  const in180Days = new Date(now.getTime() + 180 * MS_PER_DAY);
  const threeDaysAgo = new Date(now.getTime() - 3 * MS_PER_DAY);
  const in14Days = new Date(now.getTime() + 14 * MS_PER_DAY);

  const [expiringClients, orgCases, orgInvoices] = await Promise.all([
    db
      .select({
        id: schema.clients.id,
        fullName: schema.clients.fullName,
        passportNumber: schema.clients.passportNumber,
        passportExpiry: schema.clients.passportExpiry,
      })
      .from(schema.clients)
      .where(
        and(
          eq(schema.clients.organizationId, organizationId),
          lte(schema.clients.passportExpiry, in180Days)
        )
      ),
    db
      .select({
        id: schema.cases.id,
        caseNumber: schema.cases.caseNumber,
        stage: schema.cases.stage,
        travelDate: schema.cases.travelDate,
        updatedAt: schema.cases.updatedAt,
      })
      .from(schema.cases)
      .where(eq(schema.cases.organizationId, organizationId)),
    db
      .select({
        id: schema.invoices.id,
        caseId: schema.invoices.caseId,
        invoiceNumber: schema.invoices.invoiceNumber,
        totalAmount: schema.invoices.totalAmount,
        paidAmount: schema.invoices.paidAmount,
      })
      .from(schema.invoices)
      .where(eq(schema.invoices.organizationId, organizationId)),
  ]);

  const alerts = [];

  // a) Passports expiring within 180 days or already expired
  for (const client of expiringClients) {
    if (!client.passportExpiry) continue;
    const daysLeft = Math.floor(
      (new Date(client.passportExpiry).getTime() - now.getTime()) / MS_PER_DAY
    );
    const isExpired = daysLeft < 0;
    alerts.push({
      id: `passport-${client.id}`,
      type: "passport_expiry",
      severity: isExpired || daysLeft <= 30 ? "high" : "medium",
      title: isExpired ? "Expired Passport" : "Passport Expiring Soon",
      message: isExpired
        ? `${client.fullName}'s passport expired ${Math.abs(daysLeft)} day(s) ago.`
        : `${client.fullName}'s passport expires in ${daysLeft} day(s) (< 180 days).`,
      entityType: "client",
      entityId: client.id,
      link: `/dashboard/clients`,
    });
  }

  // Index unpaid balance by caseId
  const unpaidByCaseId = new Map();
  for (const inv of orgInvoices) {
    const due = Number(inv.totalAmount || 0) - Number(inv.paidAmount || 0);
    if (due > 0.01) {
      unpaidByCaseId.set(inv.caseId, (unpaidByCaseId.get(inv.caseId) || 0) + due);
    }
  }

  for (const c of orgCases) {
    const normalizedStage = String(c.stage || "").toLowerCase();
    if (TERMINAL_CASE_STAGES.has(normalizedStage)) continue;

    // b) Stalled in same stage for > 3 days
    if (c.updatedAt && new Date(c.updatedAt) < threeDaysAgo) {
      const stalledDays = Math.floor(
        (now.getTime() - new Date(c.updatedAt).getTime()) / MS_PER_DAY
      );
      alerts.push({
        id: `stalled-${c.id}`,
        type: "stalled_case",
        severity: stalledDays >= 7 ? "high" : "medium",
        title: "Stalled Case",
        message: `Case ${c.caseNumber} has been in "${c.stage}" for ${stalledDays} days.`,
        entityType: "case",
        entityId: c.id,
        link: `/dashboard/cases/${c.id}`,
      });
    }

    // c) Upcoming travel within 14 days with unpaid invoice balance
    const unpaidAmount = unpaidByCaseId.get(c.id) || 0;
    if (c.travelDate && unpaidAmount > 0.01) {
      const travelMs = new Date(c.travelDate).getTime();
      if (travelMs >= now.getTime() - MS_PER_DAY && travelMs <= in14Days.getTime()) {
        const daysToTravel = Math.max(0, Math.floor((travelMs - now.getTime()) / MS_PER_DAY));
        alerts.push({
          id: `unpaid-travel-${c.id}`,
          type: "unpaid_upcoming_travel",
          severity: "high",
          title: "Unpaid Balance Before Travel",
          message: `Case ${c.caseNumber} travels in ${daysToTravel} day(s) with ${unpaidAmount.toFixed(
            2
          )} unpaid.`,
          entityType: "case",
          entityId: c.id,
          link: `/dashboard/cases/${c.id}`,
        });
      }
    }
  }

  const severityRank = { high: 0, medium: 1, low: 2 };
  alerts.sort((a, b) => (severityRank[a.severity] ?? 9) - (severityRank[b.severity] ?? 9));

  return alerts;
}

/**
 * Feature 4: Smart Phone Normalizer & Duplicate Client Matcher.
 */
export function normalizePhone(phone) {
  if (!phone) return null;
  let cleaned = String(phone).trim().replace(/[\s\-().]/g, "");
  if (!cleaned) return null;

  if (cleaned.startsWith("00880")) {
    cleaned = `+880${cleaned.slice(5)}`;
  } else if (cleaned.startsWith("8801")) {
    cleaned = `+${cleaned}`;
  } else if (/^01\d{9}$/.test(cleaned)) {
    cleaned = `+88${cleaned}`;
  }

  return cleaned;
}

export async function findDuplicateClients(
  organizationId,
  { phone = null, passportNumber = null, excludeClientId = null } = {}
) {
  const normalizedPhone = normalizePhone(phone);
  const normalizedPassport = passportNumber
    ? String(passportNumber).trim().toUpperCase()
    : null;

  const matchConditions = [];
  if (normalizedPhone) {
    matchConditions.push(eq(schema.clients.normalizedPhone, normalizedPhone));
  }
  if (normalizedPassport) {
    matchConditions.push(
      sql`upper(${schema.clients.passportNumber}) = ${normalizedPassport}`
    );
  }

  if (matchConditions.length === 0) {
    return [];
  }

  const filters = [
    eq(schema.clients.organizationId, organizationId),
    or(...matchConditions),
  ];

  if (excludeClientId) {
    filters.push(ne(schema.clients.id, excludeClientId));
  }

  return db
    .select()
    .from(schema.clients)
    .where(and(...filters));
}

/**
 * Feature 5a: Booking Profit Margin & Loss Guard.
 */
export function evaluateBookingMargin(costAmount, sellAmount) {
  const cost = Number(costAmount || 0);
  const sell = Number(sellAmount || 0);
  const profit = Number((sell - cost).toFixed(2));
  const marginPercent = sell > 0 ? Number(((profit / sell) * 100).toFixed(2)) : 0;

  return {
    profit,
    marginPercent,
    isLoss: sell < cost,
  };
}

/**
 * Feature 5b: Invoice Overpayment Guard.
 */
export function validateInvoicePayment(totalAmount, paidAmount, newPaymentAmount) {
  const total = Number(totalAmount || 0);
  const paid = Number(paidAmount || 0);
  const payment = Number(newPaymentAmount);

  if (!Number.isFinite(payment) || payment <= 0) {
    throw new ValidationError("Payment amount must be greater than zero.");
  }

  if (paid + payment > total + 0.0001) {
    const remaining = Math.max(0, total - paid).toFixed(2);
    throw new ValidationError(
      `Payment exceeds remaining balance (${remaining}).`
    );
  }

  return {
    valid: true,
    remainingDue: Number(Math.max(0, total - (paid + payment)).toFixed(2)),
  };
}
