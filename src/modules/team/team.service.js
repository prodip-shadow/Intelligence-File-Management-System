import { hashPassword } from "@/lib/crypto";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";
import { createAuditLog } from "@/modules/audit/audit.repository";
import { findRoleByIdAndOrganization } from "@/modules/roles/roles.repository";
import * as repository from "./team.repository";
import { createStaffSchema, updateStaffRoleSchema } from "./team.validation";

export async function listTeamMembersService(organizationId) {
  return repository.listStaffByOrganization(organizationId);
}

export async function createStaffMemberService(
  { organizationId, actorName },
  input
) {
  const data = createStaffSchema.parse(input);

  const existingEmail = await repository.findUserByEmail(data.email);
  if (existingEmail) {
    throw new ValidationError("An account with this email already exists.");
  }

  const role = await findRoleByIdAndOrganization(data.roleId, organizationId);
  if (!role) {
    throw new NotFoundError("Selected role not found.");
  }

  const created = await repository.createStaffUserWithSettings({
    organizationId,
    roleId: role.id,
    name: data.name,
    email: data.email,
    phone: data.phone ? data.phone : null,
    passwordHash: hashPassword(data.password),
  });

  await createAuditLog({
    organizationId,
    actorName,
    action: "team.staff_created",
    details: `Added staff member "${created.name}" (${created.email}) with role "${role.name}"`,
  });

  return {
    ...created,
    roleName: role.name,
    isOwner: role.isOwner,
  };
}

export async function updateStaffRoleService(
  { organizationId, actorName, actorUserId },
  input
) {
  const data = updateStaffRoleSchema.parse(input);

  const staff = await repository.findStaffByIdAndOrganization(
    data.staffId,
    organizationId
  );
  if (!staff) {
    throw new NotFoundError("Staff member not found.");
  }

  const targetRole = await findRoleByIdAndOrganization(
    data.roleId,
    organizationId
  );
  if (!targetRole) {
    throw new NotFoundError("Selected role not found.");
  }

  if (staff.id === actorUserId && staff.isOwner && !targetRole.isOwner) {
    throw new ForbiddenError("You cannot remove your own Owner role.");
  }

  const updated = await repository.updateStaffRole(
    staff.id,
    organizationId,
    targetRole.id
  );

  await createAuditLog({
    organizationId,
    actorName,
    action: "team.role_updated",
    details: `Assigned role "${targetRole.name}" to "${staff.name}"`,
  });

  return {
    ...updated,
    roleName: targetRole.name,
    isOwner: targetRole.isOwner,
  };
}
