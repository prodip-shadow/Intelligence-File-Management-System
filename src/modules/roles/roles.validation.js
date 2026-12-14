import { z } from "zod";
import { ALL_PERMISSIONS } from "@/lib/permissions";

export const roleIdSchema = z.coerce.number().int().positive("Invalid role ID.");

const permissionSchema = z.enum(ALL_PERMISSIONS);

export const createRoleSchema = z.object({
  name: z.string().trim().min(2, "Role name must be at least 2 characters.").max(80),
  permissions: z.array(permissionSchema).default([]),
});

export const updateRoleSchema = z.object({
  roleId: roleIdSchema,
  name: z.string().trim().min(2, "Role name must be at least 2 characters.").max(80),
  permissions: z.array(permissionSchema).default([]),
});
