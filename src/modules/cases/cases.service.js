import { getChecklistPreset } from "@/lib/checklist-presets";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { calculateVisaReadiness, evaluateBookingMargin } from "@/lib/intelligence.service";
import { createAuditLog } from "@/modules/audit/audit.repository";
import { findClientByIdAndOrganization } from "@/modules/clients/clients.repository";
import { listPaymentsByInvoiceIds } from "@/modules/finance/finance.repository";
import { createNotification } from "@/modules/notifications/notifications.repository";
import { findStaffByIdAndOrganization } from "@/modules/team/team.repository";
import { uploadCaseDocument } from "@/services/storage/storage";
import * as repository from "./cases.repository";
import {
  caseIdSchema,
  checklistItemIdSchema,
  createCaseSchema,
  updateCaseStageSchema,
  verifyChecklistItemSchema,
} from "./cases.validation";

function parseOptionalDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new ValidationError("Please provide a valid travel date.");
  }
  return date;
}

function groupByCaseId(rows) {
  const map = new Map();
  for (const row of rows) {
    const list = map.get(row.caseId) || [];
    list.push(row);
    map.set(row.caseId, list);
  }
  return map;
}

export async function listCasesService(organizationId) {
  const [casesList, allItems, allBookings, allInvoices] = await Promise.all([
    repository.listCasesByOrganization(organizationId),
    repository.listAllChecklistItemsByOrganization(organizationId),
    repository.listAllBookingsByOrganization(organizationId),
    repository.listAllInvoicesByOrganization(organizationId),
  ]);

  const itemsByCase = groupByCaseId(allItems);
  const bookingsByCase = groupByCaseId(allBookings);
  const invoicesByCase = groupByCaseId(allInvoices);

  return casesList.map((c) => {
    const readiness = calculateVisaReadiness({
      caseData: c,
      client: { passportExpiry: c.clientPassportExpiry },
      checklistItems: itemsByCase.get(c.id) || [],
      bookings: bookingsByCase.get(c.id) || [],
      invoices: invoicesByCase.get(c.id) || [],
    });

    return {
      ...c,
      readinessScore: readiness.score,
      readinessLevel: readiness.level,
    };
  });
}

export async function getCaseDetailService(organizationId, caseIdInput) {
  const caseId = caseIdSchema.parse(caseIdInput);
  const caseData = await repository.findCaseByIdAndOrganization(
    caseId,
    organizationId
  );
  if (!caseData) {
    throw new NotFoundError("Case not found.");
  }

  const [client, assignedStaff, checklistItems, history, bookings, invoices] =
    await Promise.all([
      findClientByIdAndOrganization(caseData.clientId, organizationId),
      caseData.assignedStaffId
        ? findStaffByIdAndOrganization(caseData.assignedStaffId, organizationId)
        : Promise.resolve(null),
      repository.listChecklistItemsByCase(caseId, organizationId),
      repository.listCaseHistoryByCase(caseId, organizationId),
      repository.listBookingsByCase(caseId, organizationId),
      repository.listInvoicesByCase(caseId, organizationId),
    ]);

  const invoiceIds = invoices.map((inv) => inv.id);
  const casePayments = await listPaymentsByInvoiceIds(invoiceIds, organizationId);
  const paymentsByInvoice = new Map();
  for (const p of casePayments) {
    const list = paymentsByInvoice.get(p.invoiceId) || [];
    list.push(p);
    paymentsByInvoice.set(p.invoiceId, list);
  }

  const enrichedBookings = bookings.map((b) => ({
    ...b,
    margin: evaluateBookingMargin(b.costAmount, b.sellAmount),
  }));

  const enrichedInvoices = invoices.map((inv) => ({
    ...inv,
    dueAmount: Math.max(
      0,
      Number((Number(inv.totalAmount || 0) - Number(inv.paidAmount || 0)).toFixed(2))
    ),
    payments: paymentsByInvoice.get(inv.id) || [],
  }));

  const readiness = calculateVisaReadiness({
    caseData,
    client,
    checklistItems,
    bookings: enrichedBookings,
    invoices: enrichedInvoices,
  });

  return {
    caseData,
    client,
    assignedStaff,
    checklistItems,
    history,
    bookings: enrichedBookings,
    invoices: enrichedInvoices,
    readiness,
  };
}

export async function createCaseService({ organizationId, actorName }, input) {
  const data = createCaseSchema.parse(input);

  const client = await findClientByIdAndOrganization(
    data.clientId,
    organizationId
  );
  if (!client) {
    throw new NotFoundError("Selected client not found.");
  }

  if (data.assignedStaffId) {
    const staff = await findStaffByIdAndOrganization(
      data.assignedStaffId,
      organizationId
    );
    if (!staff) {
      throw new NotFoundError("Assigned staff member not found.");
    }
  }

  const travelDate = parseOptionalDate(data.travelDate);
  const year = new Date().getFullYear();
  const caseNumber = await repository.generateNextCaseNumber(organizationId, year);
  const presetItems = getChecklistPreset(data.destinationCountry, data.caseType);

  const created = await repository.createCaseWithChecklist({
    caseData: {
      organizationId,
      clientId: client.id,
      assignedStaffId: data.assignedStaffId,
      caseNumber,
      caseType: data.caseType,
      destinationCountry: data.destinationCountry,
      stage: "draft",
      travelDate,
    },
    checklistItems: presetItems.map((item) => ({
      ...item,
      status: "pending",
    })),
    historyEntry: {
      fromStage: null,
      toStage: "draft",
      remark: "Case created with auto-generated checklist.",
      changedByName: actorName,
    },
  });

  await createAuditLog({
    organizationId,
    actorName,
    action: "case.created",
    details: `Created case ${created.caseNumber} for "${client.fullName}" (${data.destinationCountry} - ${data.caseType})`,
  });

  if (client.userId) {
    await createNotification({
      organizationId,
      userId: client.userId,
      type: "case",
      title: `New Case ${created.caseNumber}`,
      message: `Your ${data.caseType} case for ${data.destinationCountry} has been created.`,
      link: `/portal`,
    });
  }

  return created;
}

export async function updateCaseStageService(
  { organizationId, actorName },
  input
) {
  const data = updateCaseStageSchema.parse(input);
  const existing = await repository.findCaseByIdAndOrganization(
    data.caseId,
    organizationId
  );
  if (!existing) {
    throw new NotFoundError("Case not found.");
  }

  if (data.assignedStaffId) {
    const staff = await findStaffByIdAndOrganization(
      data.assignedStaffId,
      organizationId
    );
    if (!staff) {
      throw new NotFoundError("Assigned staff member not found.");
    }
  }

  const stageChanged = existing.stage !== data.stage;
  const staffChanged =
    data.assignedStaffId !== undefined &&
    existing.assignedStaffId !== data.assignedStaffId;

  const updated = await repository.updateCaseAndRecordHistory({
    caseId: existing.id,
    organizationId,
    updates: {
      stage: data.stage,
      ...(data.assignedStaffId !== undefined
        ? { assignedStaffId: data.assignedStaffId }
        : {}),
    },
    historyEntry:
      stageChanged || data.remark || staffChanged
        ? {
            fromStage: existing.stage,
            toStage: data.stage,
            remark:
              data.remark ||
              (stageChanged
                ? `Stage changed from ${existing.stage} to ${data.stage}.`
                : "Staff assignment updated."),
            changedByName: actorName,
          }
        : null,
  });

  await createAuditLog({
    organizationId,
    actorName,
    action: "case.stage_updated",
    details: `Updated case ${existing.caseNumber}: stage=${data.stage}`,
  });

  if (stageChanged) {
    const client = await findClientByIdAndOrganization(
      existing.clientId,
      organizationId
    );
    if (client?.userId) {
      await createNotification({
        organizationId,
        userId: client.userId,
        type: "case",
        title: `Case ${existing.caseNumber} Updated`,
        message: `Your case stage moved to ${data.stage.replaceAll("_", " ")}.`,
        link: `/portal`,
      });
    }
  }

  return updated;
}

export async function uploadChecklistDocumentService(
  { organizationId, actorName },
  { caseId: rawCaseId, itemId: rawItemId, file }
) {
  const caseId = caseIdSchema.parse(rawCaseId);
  const itemId = checklistItemIdSchema.parse(rawItemId);

  const existingCase = await repository.findCaseByIdAndOrganization(
    caseId,
    organizationId
  );
  if (!existingCase) {
    throw new NotFoundError("Case not found.");
  }

  const item = await repository.findChecklistItemById(
    itemId,
    caseId,
    organizationId
  );
  if (!item) {
    throw new NotFoundError("Checklist item not found.");
  }

  const { url, detectedMime } = await uploadCaseDocument(
    file,
    organizationId,
    caseId
  );

  const updated = await repository.updateChecklistItem(
    item.id,
    caseId,
    organizationId,
    {
      status: "uploaded",
      fileUrl: url,
      detectedMime,
      rejectionNote: null,
    }
  );

  await createAuditLog({
    organizationId,
    actorName,
    action: "case.document_uploaded",
    details: `Uploaded "${item.title}" (${detectedMime}) for case ${existingCase.caseNumber}`,
  });

  return updated;
}

export async function verifyChecklistItemService(
  { organizationId, actorName },
  input
) {
  const data = verifyChecklistItemSchema.parse(input);
  const existingCase = await repository.findCaseByIdAndOrganization(
    data.caseId,
    organizationId
  );
  if (!existingCase) {
    throw new NotFoundError("Case not found.");
  }

  const item = await repository.findChecklistItemById(
    data.itemId,
    data.caseId,
    organizationId
  );
  if (!item) {
    throw new NotFoundError("Checklist item not found.");
  }

  const updated = await repository.updateChecklistItem(
    item.id,
    data.caseId,
    organizationId,
    {
      status: data.status,
      rejectionNote: data.status === "rejected" ? data.rejectionNote : null,
    }
  );

  await createAuditLog({
    organizationId,
    actorName,
    action:
      data.status === "verified"
        ? "case.document_verified"
        : "case.document_rejected",
    details: `${data.status.toUpperCase()} "${item.title}" on case ${existingCase.caseNumber}`,
  });

  const client = await findClientByIdAndOrganization(
    existingCase.clientId,
    organizationId
  );
  if (client?.userId) {
    await createNotification({
      organizationId,
      userId: client.userId,
      type: "document",
      title: `Document ${data.status === "verified" ? "Verified" : "Rejected"}`,
      message:
        data.status === "verified"
          ? `"${item.title}" for case ${existingCase.caseNumber} was verified.`
          : `"${item.title}" for case ${existingCase.caseNumber} was rejected: ${data.rejectionNote}`,
      link: `/portal`,
    });
  }

  return updated;
}
