"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth-guard";
import { PERMISSIONS } from "@/lib/permissions";
import { errorResponse, successResponse } from "@/lib/response";
import {
  createStaffMemberService,
  listTeamMembersService,
  updateStaffRoleService,
} from "./team.service";

export async function listTeamMembersAction() {
  try {
    const { user } = await requirePermission(PERMISSIONS.TEAM_MANAGE);
    const data = await listTeamMembersService(user.organizationId);
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function createStaffMemberAction(input) {
  try {
    const { user } = await requirePermission(PERMISSIONS.TEAM_MANAGE);
    const data = await createStaffMemberService(
      { organizationId: user.organizationId, actorName: user.name },
      input
    );
    revalidatePath("/dashboard/team");
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function updateStaffRoleAction(input) {
  try {
    const { user } = await requirePermission(PERMISSIONS.TEAM_MANAGE);
    const data = await updateStaffRoleService(
      {
        organizationId: user.organizationId,
        actorName: user.name,
        actorUserId: user.id,
      },
      input
    );
    revalidatePath("/dashboard/team");
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}
