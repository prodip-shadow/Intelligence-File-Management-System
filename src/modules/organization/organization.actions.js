"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth-guard";
import { PERMISSIONS } from "@/lib/permissions";
import { errorResponse, successResponse } from "@/lib/response";
import {
  requestPlanUpgrade,
  updateOrganizationBranding,
} from "./organization.service";

export async function updateOrganizationBrandingAction(input) {
  try {
    const { user } = await requirePermission(PERMISSIONS.SETTINGS_MANAGE);
    const data = await updateOrganizationBranding(
      { organizationId: user.organizationId, actorName: user.name },
      input
    );
    revalidatePath("/dashboard", "layout");
    revalidatePath("/dashboard/agency");
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function requestPlanUpgradeAction(input) {
  try {
    const { user } = await requirePermission(PERMISSIONS.SETTINGS_MANAGE);
    const data = await requestPlanUpgrade(
      { organizationId: user.organizationId, actorName: user.name },
      input
    );
    revalidatePath("/dashboard/billing");
    revalidatePath("/dashboard");
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}
