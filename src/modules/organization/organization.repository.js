import { and, desc, eq, isNotNull, ne } from "drizzle-orm";
import { db, schema } from "@/db/drizzle";

export async function findOrganizationById(organizationId) {
  const [org] = await db
    .select()
    .from(schema.organizations)
    .where(eq(schema.organizations.id, organizationId))
    .limit(1);
  return org || null;
}

export async function findOrganizationBySlugExcludingId(slug, organizationId) {
  const [org] = await db
    .select({ id: schema.organizations.id })
    .from(schema.organizations)
    .where(
      and(
        eq(schema.organizations.slug, slug),
        ne(schema.organizations.id, organizationId)
      )
    )
    .limit(1);
  return org || null;
}

export async function updateOrganization(organizationId, data) {
  const [org] = await db
    .update(schema.organizations)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(eq(schema.organizations.id, organizationId))
    .returning();
  return org || null;
}

export async function getDashboardCountsAndData(organizationId) {
  const now = new Date();
  const msPerDay = 24 * 60 * 60 * 1000;
  const in180Days = new Date(now.getTime() + 180 * msPerDay);
  const threeDaysAgo = new Date(now.getTime() - 3 * msPerDay);
  const in14Days = new Date(now.getTime() + 14 * msPerDay);

  const [
    clientsList,
    casesList,
    pendingDocsList,
    invoicesList,
    recentAuditLogs,
  ] = await Promise.all([
    db
      .select({
        id: schema.clients.id,
        fullName: schema.clients.fullName,
        passportExpiry: schema.clients.passportExpiry,
      })
      .from(schema.clients)
      .where(eq(schema.clients.organizationId, organizationId)),
    db
      .select({
        id: schema.cases.id,
        caseNumber: schema.cases.caseNumber,
        caseType: schema.cases.caseType,
        destinationCountry: schema.cases.destinationCountry,
        stage: schema.cases.stage,
        travelDate: schema.cases.travelDate,
        createdAt: schema.cases.createdAt,
        updatedAt: schema.cases.updatedAt,
        clientName: schema.clients.fullName,
      })
      .from(schema.cases)
      .innerJoin(schema.clients, eq(schema.cases.clientId, schema.clients.id))
      .where(eq(schema.cases.organizationId, organizationId))
      .orderBy(desc(schema.cases.createdAt)),
    db
      .select({ id: schema.caseChecklistItems.id })
      .from(schema.caseChecklistItems)
      .where(
        and(
          eq(schema.caseChecklistItems.organizationId, organizationId),
          eq(schema.caseChecklistItems.status, "uploaded")
        )
      ),
    db
      .select({
        caseId: schema.invoices.caseId,
        totalAmount: schema.invoices.totalAmount,
        paidAmount: schema.invoices.paidAmount,
      })
      .from(schema.invoices)
      .where(eq(schema.invoices.organizationId, organizationId)),
    db
      .select()
      .from(schema.auditLogs)
      .where(eq(schema.auditLogs.organizationId, organizationId))
      .orderBy(desc(schema.auditLogs.createdAt), desc(schema.auditLogs.id))
      .limit(8),
  ]);

  const activeCases = casesList.filter(
    (c) => !["approved", "rejected"].includes(String(c.stage || "").toLowerCase())
  );

  let collectedRevenue = 0;
  let outstandingDues = 0;
  const unpaidByCaseId = new Map();

  for (const inv of invoicesList) {
    const total = Number(inv.totalAmount || 0);
    const paid = Number(inv.paidAmount || 0);
    const due = Math.max(0, total - paid);
    collectedRevenue += paid;
    outstandingDues += due;
    if (due > 0.01) {
      unpaidByCaseId.set(inv.caseId, (unpaidByCaseId.get(inv.caseId) || 0) + due);
    }
  }

  const operationalInsights = [];

  for (const client of clientsList) {
    if (!client.passportExpiry) continue;
    const expiry = new Date(client.passportExpiry);
    if (expiry > in180Days) continue;
    const daysLeft = Math.floor((expiry.getTime() - now.getTime()) / msPerDay);
    const isExpired = daysLeft < 0;
    operationalInsights.push({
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

  for (const c of activeCases) {
    if (c.updatedAt && new Date(c.updatedAt) < threeDaysAgo) {
      const stalledDays = Math.floor(
        (now.getTime() - new Date(c.updatedAt).getTime()) / msPerDay
      );
      operationalInsights.push({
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

    const unpaidAmount = unpaidByCaseId.get(c.id) || 0;
    if (c.travelDate && unpaidAmount > 0.01) {
      const travelMs = new Date(c.travelDate).getTime();
      if (travelMs >= now.getTime() - msPerDay && travelMs <= in14Days.getTime()) {
        const daysToTravel = Math.max(
          0,
          Math.floor((travelMs - now.getTime()) / msPerDay)
        );
        operationalInsights.push({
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
  operationalInsights.sort(
    (a, b) => (severityRank[a.severity] ?? 9) - (severityRank[b.severity] ?? 9)
  );

  return {
    kpis: {
      activeClientsCount: clientsList.length,
      activeCasesCount: activeCases.length,
      pendingDocReviewsCount: pendingDocsList.length,
      collectedRevenue: Number(collectedRevenue.toFixed(2)),
      outstandingDues: Number(outstandingDues.toFixed(2)),
    },
    recentCases: casesList.slice(0, 5),
    recentAuditLogs,
    operationalInsights,
  };
}

export async function getUsageCounts(organizationId) {
  const [staffRows, caseRows, uploadedFilesRows] = await Promise.all([
    db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(
        and(
          eq(schema.users.organizationId, organizationId),
          eq(schema.users.userType, "staff")
        )
      ),
    db
      .select({ stage: schema.cases.stage })
      .from(schema.cases)
      .where(eq(schema.cases.organizationId, organizationId)),
    db
      .select({ id: schema.caseChecklistItems.id })
      .from(schema.caseChecklistItems)
      .where(
        and(
          eq(schema.caseChecklistItems.organizationId, organizationId),
          isNotNull(schema.caseChecklistItems.fileUrl)
        )
      ),
  ]);

  const activeCasesCount = caseRows.filter(
    (c) => !["approved", "rejected"].includes(String(c.stage || "").toLowerCase())
  ).length;

  return {
    staffSeats: staffRows.length,
    activeCases: activeCasesCount,
    uploadedFiles: uploadedFilesRows.length,
  };
}
