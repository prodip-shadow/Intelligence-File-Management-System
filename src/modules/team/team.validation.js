import { z } from "zod";

export const staffIdSchema = z.coerce.number().int().positive("Invalid staff ID.");
export const roleIdSchema = z.coerce.number().int().positive("Invalid role ID.");

export const createStaffSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password must not exceed 128 characters."),
  roleId: roleIdSchema,
});

export const updateStaffRoleSchema = z.object({
  staffId: staffIdSchema,
  roleId: roleIdSchema,
});
