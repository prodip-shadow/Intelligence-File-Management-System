"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth-guard";
import { PERMISSIONS } from "@/lib/permissions";
import { errorResponse, successResponse } from "@/lib/response";
import {
  createRoleService,
  deleteRoleService,
  listRolesService,
  updateRoleService,
} from "./roles.service";

export async function listRolesAction() {
  try {
    const { user } = await requirePermission(PERMISSIONS.TEAM_MANAGE);
    const data = await listRolesService(user.organizationId);
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function createRoleAction(input) {
  try {
    const { user } = await requirePermission(PERMISSIONS.TEAM_MANAGE);
    const data = await createRoleService(user.organizationId, input);
    revalidatePath("/dashboard/team");
    revalidatePath("/dashboard/settings");
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function updateRoleAction(input) {
  try {
    const { user } = await requirePermission(PERMISSIONS.TEAM_MANAGE);
    const data = await updateRoleService(user.organizationId, input);
    revalidatePath("/dashboard/team");
    revalidatePath("/dashboard/settings");
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function deleteRoleAction(roleId) {
  try {
    const { user } = await requirePermission(PERMISSIONS.TEAM_MANAGE);
    const data = await deleteRoleService(user.organizationId, roleId);
    revalidatePath("/dashboard/team");
    revalidatePath("/dashboard/settings");
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}
