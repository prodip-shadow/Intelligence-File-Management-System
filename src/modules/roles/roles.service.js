import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";
import { ALL_PERMISSIONS } from "@/lib/permissions";
import * as repository from "./roles.repository";
import {
  createRoleSchema,
  roleIdSchema,
  updateRoleSchema,
} from "./roles.validation";

export async function listRolesService(organizationId) {
  return repository.listRolesByOrganization(organizationId);
}

export async function createRoleService(organizationId, input) {
  const data = createRoleSchema.parse(input);
  const existing = await repository.findRoleByNameAndOrganization(
    data.name,
    organizationId
  );

  if (existing) {
    throw new ValidationError("A role with this name already exists.");
  }

  const uniquePermissions = [...new Set(data.permissions)];

  return repository.createRole({
    organizationId,
    name: data.name,
    permissions: uniquePermissions,
    isOwner: false,
  });
}

export async function updateRoleService(organizationId, input) {
  const data = updateRoleSchema.parse(input);
  const existing = await repository.findRoleByIdAndOrganization(
    data.roleId,
    organizationId
  );

  if (!existing) {
    throw new NotFoundError("Role not found.");
  }

  if (existing.name !== data.name) {
    const duplicate = await repository.findRoleByNameAndOrganization(
      data.name,
      organizationId
    );
    if (duplicate && duplicate.id !== existing.id) {
      throw new ValidationError("A role with this name already exists.");
    }
  }

  const nextPermissions = existing.isOwner
    ? [...ALL_PERMISSIONS]
    : [...new Set(data.permissions)];

  return repository.updateRole(existing.id, organizationId, {
    name: data.name,
    permissions: nextPermissions,
  });
}

export async function deleteRoleService(organizationId, roleIdInput) {
  const roleId = roleIdSchema.parse(roleIdInput);
  const existing = await repository.findRoleByIdAndOrganization(
    roleId,
    organizationId
  );

  if (!existing) {
    throw new NotFoundError("Role not found.");
  }

  if (existing.isOwner) {
    throw new ForbiddenError("The Owner role cannot be deleted.");
  }

  await repository.deleteRole(existing.id, organizationId);
  return { deleted: true, id: existing.id };
}
