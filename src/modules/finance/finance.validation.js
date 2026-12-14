import { z } from "zod";

export const BOOKING_TYPES = ["flight", "hotel", "insurance", "tour"];
export const BOOKING_STATUSES = ["pending", "confirmed", "cancelled"];
export const PAYMENT_METHODS = ["cash", "bkash", "nagad", "bank", "card"];

export const createBookingSchema = z.object({
  caseId: z.coerce.number().int().positive("Invalid case ID."),
  bookingType: z.enum(BOOKING_TYPES, { message: "Invalid booking type." }),
  provider: z
    .string()
    .trim()
    .min(2, "Provider name is required.")
    .max(120),
  referenceCode: z.string().trim().max(80).optional().or(z.literal("")),
  costAmount: z.coerce
    .number()
    .min(0, "Cost amount cannot be negative."),
  sellAmount: z.coerce
    .number()
    .min(0, "Sell amount cannot be negative."),
  status: z.enum(BOOKING_STATUSES).default("confirmed"),
});

export const updateBookingSchema = createBookingSchema.extend({
  bookingId: z.coerce.number().int().positive("Invalid booking ID."),
});

export const createInvoiceSchema = z.object({
  caseId: z.coerce.number().int().positive("Invalid case ID."),
  totalAmount: z.coerce
    .number()
    .positive("Invoice total amount must be greater than zero."),
  dueDate: z.string().trim().optional().or(z.literal("")),
});

export const recordPaymentSchema = z.object({
  invoiceId: z.coerce.number().int().positive("Invalid invoice ID."),
  amount: z.coerce
    .number()
    .positive("Payment amount must be greater than zero."),
  method: z.enum(PAYMENT_METHODS, { message: "Invalid payment method." }),
  reference: z.string().trim().max(120).optional().or(z.literal("")),
});
