import { z } from "zod";

export const registerClientForAgencySchema = z.object({
  agencySlug: z.string().trim().min(2, "Invalid agency link.").max(120),
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(160),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address."),
  phone: z
    .string()
    .trim()
    .min(6, "Please enter a valid phone number.")
    .max(40),
  passportNumber: z.string().trim().max(64).optional().or(z.literal("")),
  passportExpiry: z.string().trim().optional().or(z.literal("")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password must not exceed 128 characters."),
});

export const createClientServiceRequestSchema = z.object({
  destinationCountry: z
    .string()
    .trim()
    .min(2, "Destination country is required.")
    .max(100),
  caseType: z.string().trim().min(2, "Service type is required.").max(80),
  travelDate: z.string().trim().optional().or(z.literal("")),
});
