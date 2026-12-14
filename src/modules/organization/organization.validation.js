import { z } from "zod";

export const PLAN_TIERS = ["starter", "pro", "enterprise"];

export const updateOrganizationBrandingSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Agency name must be at least 2 characters.")
    .max(160),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Portal slug must be at least 2 characters.")
    .max(120)
    .regex(
      /^[a-z0-9-]+$/,
      "Slug can only contain lowercase letters, numbers, and hyphens."
    ),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .min(3, "Currency code must be at least 3 characters.")
    .max(12),
  logoUrl: z
    .string()
    .trim()
    .url("Please enter a valid logo URL.")
    .optional()
    .or(z.literal("")),
  brandColor: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Brand color must be a valid hex code (e.g. #0f172a)."),
});

export const requestPlanUpgradeSchema = z.object({
  plan: z.enum(PLAN_TIERS, { message: "Please select a valid plan." }),
});
