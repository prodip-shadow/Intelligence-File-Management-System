import { NotFoundError, ValidationError } from "@/lib/errors";
import { findDuplicateClients, normalizePhone } from "@/lib/intelligence.service";
import { createAuditLog } from "@/modules/audit/audit.repository";
import * as repository from "./clients.repository";
import {
  createClientSchema,
  updateClientSchema,
} from "./clients.validation";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function getPassportValidityStatus(passportExpiry) {
  if (!passportExpiry) {
    return {
      passportDaysRemaining: null,
      isPassportExpired: false,
      isPassportExpiringSoon: false,
    };
  }

  const expiry = new Date(passportExpiry);
  if (Number.isNaN(expiry.getTime())) {
    return {
      passportDaysRemaining: null,
      isPassportExpired: false,
      isPassportExpiringSoon: false,
    };
  }

  const daysRemaining = Math.floor((expiry.getTime() - Date.now()) / MS_PER_DAY);
  return {
    passportDaysRemaining: daysRemaining,
    isPassportExpired: daysRemaining < 0,
    isPassportExpiringSoon: daysRemaining <= 180,
  };
}

function enrichClient(client) {
  return {
    ...client,
    ...getPassportValidityStatus(client.passportExpiry),
  };
}

function parseOptionalDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new ValidationError("Please provide a valid passport expiry date.");
  }
  return date;
}

export async function listClientsService(organizationId) {
  const rows = await repository.listClientsByOrganization(organizationId);
  return rows.map(enrichClient);
}

export async function createClientService({ organizationId, actorName }, input) {
  const data = createClientSchema.parse(input);
  const phone = data.phone ? data.phone : null;
  const normalizedPhone = normalizePhone(phone);
  const passportNumber = data.passportNumber
    ? data.passportNumber.trim().toUpperCase()
    : null;
  const passportExpiry = parseOptionalDate(data.passportExpiry);

  const duplicates = await findDuplicateClients(organizationId, {
    phone,
    passportNumber,
  });

  if (duplicates.length > 0 && !data.confirmDuplicate) {
    return {
      duplicateWarning: true,
      duplicates: duplicates.map((d) => ({
        id: d.id,
        fullName: d.fullName,
        phone: d.phone,
        passportNumber: d.passportNumber,
      })),
      client: null,
    };
  }

  const client = await repository.createClient({
    organizationId,
    fullName: data.fullName,
    phone,
    normalizedPhone,
    passportNumber,
    passportExpiry,
  });

  await createAuditLog({
    organizationId,
    actorName,
    action: "client.created",
    details: `Created client "${client.fullName}" (ID: ${client.id})`,
  });

  return {
    duplicateWarning: false,
    duplicates: [],
    client: enrichClient(client),
  };
}

export async function updateClientService({ organizationId, actorName }, input) {
  const data = updateClientSchema.parse(input);
  const existing = await repository.findClientByIdAndOrganization(
    data.clientId,
    organizationId
  );

  if (!existing) {
    throw new NotFoundError("Client not found.");
  }

  const phone = data.phone ? data.phone : null;
  const normalizedPhone = normalizePhone(phone);
  const passportNumber = data.passportNumber
    ? data.passportNumber.trim().toUpperCase()
    : null;
  const passportExpiry = parseOptionalDate(data.passportExpiry);

  const duplicates = await findDuplicateClients(organizationId, {
    phone,
    passportNumber,
    excludeClientId: existing.id,
  });

  if (duplicates.length > 0 && !data.confirmDuplicate) {
    return {
      duplicateWarning: true,
      duplicates: duplicates.map((d) => ({
        id: d.id,
        fullName: d.fullName,
        phone: d.phone,
        passportNumber: d.passportNumber,
      })),
      client: null,
    };
  }

  const updated = await repository.updateClient(existing.id, organizationId, {
    fullName: data.fullName,
    phone,
    normalizedPhone,
    passportNumber,
    passportExpiry,
  });

  await createAuditLog({
    organizationId,
    actorName,
    action: "client.updated",
    details: `Updated client "${updated.fullName}" (ID: ${updated.id})`,
  });

  return {
    duplicateWarning: false,
    duplicates: [],
    client: enrichClient(updated),
  };
}
