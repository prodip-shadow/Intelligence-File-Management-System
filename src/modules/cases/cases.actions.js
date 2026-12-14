"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth-guard";
import { PERMISSIONS } from "@/lib/permissions";
import { errorResponse, successResponse } from "@/lib/response";
import {
  createCaseService,
  updateCaseStageService,
  uploadChecklistDocumentService,
  verifyChecklistItemService,
} from "./cases.service";

export async function createCaseAction(input) {
  try {
    const { user } = await requirePermission(PERMISSIONS.CASES_MANAGE);
    const data = await createCaseService(
      { organizationId: user.organizationId, actorName: user.name },
      input
    );
    revalidatePath("/dashboard/cases");
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function updateCaseStageAction(input) {
  try {
    const { user } = await requirePermission(PERMISSIONS.CASES_MANAGE);
    const data = await updateCaseStageService(
      { organizationId: user.organizationId, actorName: user.name },
      input
    );
    revalidatePath("/dashboard/cases");
    revalidatePath(`/dashboard/cases/${data.id}`);
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function uploadChecklistDocumentAction(formData) {
  try {
    const { user } = await requirePermission(PERMISSIONS.CASES_MANAGE);
    const caseId = formData.get("caseId");
    const itemId = formData.get("itemId");
    const file = formData.get("file");

    const data = await uploadChecklistDocumentService(
      { organizationId: user.organizationId, actorName: user.name },
      { caseId, itemId, file }
    );
    revalidatePath(`/dashboard/cases/${caseId}`);
    revalidatePath("/dashboard/cases");
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function verifyChecklistItemAction(input) {
  try {
    const { user } = await requirePermission(PERMISSIONS.DOCUMENTS_VERIFY);
    const data = await verifyChecklistItemService(
      { organizationId: user.organizationId, actorName: user.name },
      input
    );
    revalidatePath(`/dashboard/cases/${input.caseId}`);
    revalidatePath("/dashboard/cases");
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}
