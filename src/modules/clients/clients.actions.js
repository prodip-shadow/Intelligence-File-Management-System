"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth-guard";
import { PERMISSIONS } from "@/lib/permissions";
import { errorResponse, successResponse } from "@/lib/response";
import {
  createClientService,
  listClientsService,
  updateClientService,
} from "./clients.service";

export async function listClientsAction() {
  try {
    const { user } = await requirePermission(PERMISSIONS.CLIENTS_VIEW);
    const data = await listClientsService(user.organizationId);
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function createClientAction(input) {
  try {
    const { user } = await requirePermission(PERMISSIONS.CLIENTS_MANAGE);
    const data = await createClientService(
      { organizationId: user.organizationId, actorName: user.name },
      input
    );
    if (!data.duplicateWarning) {
      revalidatePath("/dashboard/clients");
    }
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function updateClientAction(input) {
  try {
    const { user } = await requirePermission(PERMISSIONS.CLIENTS_MANAGE);
    const data = await updateClientService(
      { organizationId: user.organizationId, actorName: user.name },
      input
    );
    if (!data.duplicateWarning) {
      revalidatePath("/dashboard/clients");
    }
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}
