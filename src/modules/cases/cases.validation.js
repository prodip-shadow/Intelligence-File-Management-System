import { z } from "zod";
import { CASE_STAGES } from "@/lib/checklist-presets";

export const caseIdSchema = z.coerce.number().int().positive("Invalid case ID.");
export const checklistItemIdSchema = z.coerce
  .number()
  .int()
  .positive("Invalid checklist item ID.");

export const createCaseSchema = z.object({
  clientId: z.coerce.number().int().positive("Please select a client."),
  destinationCountry: z
    .string()
    .trim()
    .min(2, "Destination country is required.")
    .max(100),
  caseType: z.string().trim().min(2, "Service type is required.").max(80),
  travelDate: z.string().trim().optional().or(z.literal("")),
  assignedStaffId: z
    .union([z.coerce.number().int().positive(), z.literal(""), z.null()])
    .optional()
    .transform((val) => (val === "" || val === undefined ? null : val)),
});

export const updateCaseStageSchema = z.object({
  caseId: caseIdSchema,
  stage: z.enum(CASE_STAGES, { message: "Invalid case stage." }),
  remark: z.string().trim().max(500).optional().or(z.literal("")),
  assignedStaffId: z
    .union([z.coerce.number().int().positive(), z.literal(""), z.null()])
    .optional()
    .transform((val) => (val === "" || val === undefined ? null : val)),
});

export const verifyChecklistItemSchema = z
  .object({
    caseId: caseIdSchema,
    itemId: checklistItemIdSchema,
    status: z.enum(["verified", "rejected"], {
      message: "Status must be verified or rejected.",
    }),
    rejectionNote: z.string().trim().max(500).optional().or(z.literal("")),
  })
  .refine(
    (data) => data.status !== "rejected" || Boolean(data.rejectionNote?.trim()),
    {
      message: "Please provide a rejection note when rejecting a document.",
      path: ["rejectionNote"],
    }
  );
