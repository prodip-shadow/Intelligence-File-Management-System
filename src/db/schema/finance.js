import {
  pgTable,
  serial,
  integer,
  varchar,
  numeric,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm/_relations";
import { organizations } from "./organizations.js";
import { cases } from "./cases.js";

export const bookings = pgTable(
  "bookings",
  {
    id: serial("id").primaryKey(),
    organizationId: integer("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    caseId: integer("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    bookingType: varchar("booking_type", { length: 40 }).notNull(),
    provider: varchar("provider", { length: 120 }).notNull(),
    referenceCode: varchar("reference_code", { length: 80 }),
    costAmount: numeric("cost_amount", { precision: 12, scale: 2 }).default("0.00").notNull(),
    sellAmount: numeric("sell_amount", { precision: 12, scale: 2 }).default("0.00").notNull(),
    status: varchar("status", { length: 32 }).default("Pending").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("bookings_organization_id_idx").on(table.organizationId),
    index("bookings_case_id_idx").on(table.caseId),
  ]
);

export const invoices = pgTable(
  "invoices",
  {
    id: serial("id").primaryKey(),
    organizationId: integer("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    caseId: integer("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    invoiceNumber: varchar("invoice_number", { length: 64 }).notNull(),
    totalAmount: numeric("total_amount", { precision: 12, scale: 2 }).default("0.00").notNull(),
    paidAmount: numeric("paid_amount", { precision: 12, scale: 2 }).default("0.00").notNull(),
    status: varchar("status", { length: 32 }).default("Unpaid").notNull(),
    dueDate: timestamp("due_date", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("invoices_organization_id_idx").on(table.organizationId),
    index("invoices_case_id_idx").on(table.caseId),
    uniqueIndex("invoices_org_invoice_number_uidx").on(
      table.organizationId,
      table.invoiceNumber
    ),
  ]
);

export const payments = pgTable(
  "payments",
  {
    id: serial("id").primaryKey(),
    organizationId: integer("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    invoiceId: integer("invoice_id")
      .notNull()
      .references(() => invoices.id, { onDelete: "cascade" }),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    method: varchar("method", { length: 40 }).notNull(),
    reference: varchar("reference", { length: 120 }),
    recordedByName: varchar("recorded_by_name", { length: 120 }).notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("payments_organization_id_idx").on(table.organizationId),
    index("payments_invoice_id_idx").on(table.invoiceId),
  ]
);

export const bookingsRelations = relations(bookings, ({ one }) => ({
  organization: one(organizations, {
    fields: [bookings.organizationId],
    references: [organizations.id],
  }),
  case: one(cases, {
    fields: [bookings.caseId],
    references: [cases.id],
  }),
}));

export const invoicesRelations = relations(invoices, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [invoices.organizationId],
    references: [organizations.id],
  }),
  case: one(cases, {
    fields: [invoices.caseId],
    references: [cases.id],
  }),
  payments: many(payments),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  organization: one(organizations, {
    fields: [payments.organizationId],
    references: [organizations.id],
  }),
  invoice: one(invoices, {
    fields: [payments.invoiceId],
    references: [invoices.id],
  }),
}));
