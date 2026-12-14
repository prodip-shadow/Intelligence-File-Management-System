import { z } from "zod";

export const clientIdSchema = z.coerce.number().int().positive("Invalid client ID.");

export const createClientSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(160),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  passportNumber: z.string().trim().max(64).optional().or(z.literal("")),
  passportExpiry: z.string().trim().optional().or(z.literal("")),
  confirmDuplicate: z.boolean().optional().default(false),
});

export const updateClientSchema = createClientSchema.extend({
  clientId: clientIdSchema,
});
