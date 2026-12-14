import { toSafeUser } from "@/lib/auth-guard";
import { getChecklistPreset } from "@/lib/checklist-presets";
import { AUTH_CONFIG } from "@/lib/config";
import { generateToken, hashPassword, hashToken } from "@/lib/crypto";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { findDuplicateClients, normalizePhone } from "@/lib/intelligence.service";
import { createAuditLog } from "@/modules/audit/audit.repository";
import {
  createSession,
  findUserByEmail,
} from "@/modules/auth/auth.repository";
import {
  createCaseWithChecklist,
  generateNextCaseNumber,
} from "@/modules/cases/cases.repository";
import { checklistItemIdSchema } from "@/modules/cases/cases.validation";
import { listPaymentsByInvoiceIds } from "@/modules/finance/finance.repository";
import {
  createNotification,
  listNotificationsByUserId,
} from "@/modules/notifications/notifications.repository";
import { findOrganizationById } from "@/modules/organization/organization.repository";
import { uploadCaseDocument } from "@/services/storage/storage";
import * as repository from "./portal.repository";
import {
  createClientServiceRequestSchema,
  registerClientForAgencySchema,
} from "./portal.validation";

function parseOptionalDate(value, label = "date") {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new ValidationError(`Please provide a valid ${label}.`);
  }
  return date;
}

async function notifyAgencyStaff(organizationId, { type, title, message, link }) {
  const staffIds = await repository.listStaffUserIdsByOrganization(organizationId);
  await Promise.all(
    staffIds.map((staffUserId) =>
      createNotification({
        organizationId,
        userId: staffUserId,
        type,
        title,
        message,
        link,
      })
    )
  );
}

export async function getPublicAgencyBySlug(slug) {
  if (!slug) return null;
  const org = await repository.findOrganizationBySlug(
    String(slug).trim().toLowerCase()
  );
  if (!org) return null;
  return {
    id: org.id,
    name: org.name,
    slug: org.slug,
    sector: org.sector,
    currency: org.currency,
    logoUrl: org.logoUrl,
    brandColor: org.brandColor,
  };
}

export async function registerClientForAgencyService(input, requestMeta = {}) {
  const data = registerClientForAgencySchema.parse(input);
  const org = await repository.findOrganizationBySlug(
    data.agencySlug.toLowerCase()
  );
  if (!org) {
    throw new NotFoundError("Agency workspace not found.");
  }

  const existingUser = await findUserByEmail(data.email);
  if (existingUser) {
    throw new ValidationError("An account with this email already exists.");
  }

  const normalizedPhone = normalizePhone(data.phone);
  const passportNumber = data.passportNumber
    ? data.passportNumber.trim().toUpperCase()
    : null;
  const passportExpiry = parseOptionalDate(
    data.passportExpiry,
    "passport expiry date"
  );

  const duplicates = await findDuplicateClients(org.id, {
    phone: data.phone,
    passportNumber,
  });
  if (duplicates.length > 0) {
    throw new ValidationError(
      "A client with this phone or passport number is already registered with this agency. Please sign in or contact the agency."
    );
  }

  const { user, client } = await repository.createClientUserAndProfile({
    organizationId: org.id,
    fullName: data.fullName,
    email: data.email,
    phone: data.phone,
    normalizedPhone,
    passportNumber,
    passportExpiry,
    passwordHash: hashPassword(data.password),
  });

  const sessionToken = generateToken(32);
  const tokenHash = hashToken(sessionToken);
  const expiresAt = new Date(Date.now() + AUTH_CONFIG.sessionDurationMs);

  await createSession({
    userId: user.id,
    tokenHash,
    ipAddress: requestMeta.ipAddress || null,
    userAgent: requestMeta.userAgent || null,
    expiresAt,
  });

  await Promise.all([
    createAuditLog({
      organizationId: org.id,
      actorName: client.fullName,
      action: "portal.client_registered",
      details: `Client "${client.fullName}" self-registered via /p/${org.slug}`,
    }),
    notifyAgencyStaff(org.id, {
      type: "client",
      title: "New Client Registered",
      message: `${client.fullName} registered via your branded client portal.`,
      link: "/dashboard/clients",
    }),
  ]);

  return {
    user: toSafeUser(user, org, null),
    sessionToken,
    expiresAt,
  };
}

export async function getClientPortalData(user) {
  const organization = await findOrganizationById(user.organizationId);
  const client = await repository.findClientByUserIdAndOrganization(
    user.id,
    user.organizationId
  );

  if (!organization || !client) {
    throw new NotFoundError("Client portal profile not found.");
  }

  const [casesList, notifications] = await Promise.all([
    repository.listCasesByClient(client.id, organization.id),
    listNotificationsByUserId(user.id),
  ]);

  const caseIds = casesList.map((c) => c.id);
  const [checklistItems, history, bookings, invoices] = await Promise.all([
    repository.listChecklistItemsByCaseIds(caseIds, organization.id),
    repository.listCaseHistoryByCaseIds(caseIds, organization.id),
    repository.listBookingsByCaseIds(caseIds, organization.id),
    repository.listInvoicesByCaseIds(caseIds, organization.id),
  ]);

  const invoiceIds = invoices.map((i) => i.id);
  const payments = await listPaymentsByInvoiceIds(invoiceIds, organization.id);

  const paymentsByInvoice = new Map();
  for (const p of payments) {
    const list = paymentsByInvoice.get(p.invoiceId) || [];
    list.push(p);
    paymentsByInvoice.set(p.invoiceId, list);
  }

  const groupByCase = (rows) => {
    const map = new Map();
    for (const r of rows) {
      const list = map.get(r.caseId) || [];
      list.push(r);
      map.set(r.caseId, list);
    }
    return map;
  };

  const itemsMap = groupByCase(checklistItems);
  const historyMap = groupByCase(history);
  const bookingsMap = groupByCase(bookings);
  const invoicesMap = groupByCase(
    invoices.map((inv) => ({
      ...inv,
      dueAmount: Math.max(
        0,
        Number((Number(inv.totalAmount || 0) - Number(inv.paidAmount || 0)).toFixed(2))
      ),
      payments: paymentsByInvoice.get(inv.id) || [],
    }))
  );

  const cases = casesList.map((c) => ({
    ...c,
    checklistItems: itemsMap.get(c.id) || [],
    history: historyMap.get(c.id) || [],
    bookings: bookingsMap.get(c.id) || [],
    invoices: invoicesMap.get(c.id) || [],
  }));

  return {
    organization,
    client,
    cases,
    notifications,
  };
}

export async function createClientServiceRequestService(user, input) {
  const data = createClientServiceRequestSchema.parse(input);
  const client = await repository.findClientByUserIdAndOrganization(
    user.id,
    user.organizationId
  );
  if (!client) {
    throw new NotFoundError("Client profile not found.");
  }

  const travelDate = parseOptionalDate(data.travelDate, "travel date");
  const year = new Date().getFullYear();
  const caseNumber = await generateNextCaseNumber(user.organizationId, year);
  const presetItems = getChecklistPreset(data.destinationCountry, data.caseType);

  const created = await createCaseWithChecklist({
    caseData: {
      organizationId: user.organizationId,
      clientId: client.id,
      assignedStaffId: null,
      caseNumber,
      caseType: data.caseType,
      destinationCountry: data.destinationCountry,
      stage: "documents_pending",
      travelDate,
    },
    checklistItems: presetItems.map((item) => ({
      ...item,
      status: "pending",
    })),
    historyEntry: {
      fromStage: null,
      toStage: "documents_pending",
      remark: "Client submitted service request via self-service portal.",
      changedByName: client.fullName,
    },
  });

  await Promise.all([
    createAuditLog({
      organizationId: user.organizationId,
      actorName: client.fullName,
      action: "portal.service_requested",
      details: `Client requested ${data.caseType} for ${data.destinationCountry} (${caseNumber})`,
    }),
    notifyAgencyStaff(user.organizationId, {
      type: "case",
      title: `New Service Request ${caseNumber}`,
      message: `${client.fullName} requested ${data.caseType} (${data.destinationCountry}).`,
      link: `/dashboard/cases/${created.id}`,
    }),
  ]);

  return created;
}

export async function uploadClientChecklistDocumentService(
  user,
  { itemId: rawItemId, file }
) {
  const itemId = checklistItemIdSchema.parse(rawItemId);
  const client = await repository.findClientByUserIdAndOrganization(
    user.id,
    user.organizationId
  );
  if (!client) {
    throw new NotFoundError("Client profile not found.");
  }

  const found = await repository.findChecklistItemForClient(
    itemId,
    client.id,
    user.organizationId
  );
  if (!found) {
    throw new NotFoundError("Checklist item not found.");
  }

  const { item, caseNumber } = found;
  const { url, detectedMime } = await uploadCaseDocument(
    file,
    user.organizationId,
    item.caseId
  );

  const updated = await repository.updateChecklistItemUpload(
    item.id,
    item.caseId,
    user.organizationId,
    { fileUrl: url, detectedMime }
  );

  await Promise.all([
    createAuditLog({
      organizationId: user.organizationId,
      actorName: client.fullName,
      action: "portal.document_uploaded",
      details: `Client uploaded "${item.title}" (${detectedMime}) on ${caseNumber}`,
    }),
    notifyAgencyStaff(user.organizationId, {
      type: "document",
      title: `Document Uploaded (${caseNumber})`,
      message: `${client.fullName} uploaded "${item.title}" for review.`,
      link: `/dashboard/cases/${item.caseId}`,
    }),
  ]);

  return updated;
}
