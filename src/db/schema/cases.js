import {
  pgTable,
  serial,
  integer,
  varchar,
  text,
  boolean,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm/_relations";
import { organizations } from "./organizations.js";
import { clients } from "./clients.js";
import { users } from "./users.js";

export const cases = pgTable(
  "cases",
  {
    id: serial("id").primaryKey(),
    organizationId: integer("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    clientId: integer("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    assignedStaffId: integer("assigned_staff_id").references(() => users.id, {
      onDelete: "set null",
    }),
    caseNumber: varchar("case_number", { length: 64 }).notNull(),
    caseType: varchar("case_type", { length: 80 }).notNull(),
    destinationCountry: varchar("destination_country", { length: 100 }).notNull(),
    stage: varchar("stage", { length: 40 }).default("Draft").notNull(),
    travelDate: timestamp("travel_date", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("cases_organization_id_idx").on(table.organizationId),
    index("cases_client_id_idx").on(table.clientId),
    index("cases_assigned_staff_id_idx").on(table.assignedStaffId),
    index("cases_stage_idx").on(table.organizationId, table.stage),
    uniqueIndex("cases_org_case_number_uidx").on(table.organizationId, table.caseNumber),
  ]
);

export const caseChecklistItems = pgTable(
  "case_checklist_items",
  {
    id: serial("id").primaryKey(),
    organizationId: integer("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    caseId: integer("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 160 }).notNull(),
    documentType: varchar("document_type", { length: 80 }).notNull(),
    isMandatory: boolean("is_mandatory").default(true).notNull(),
    status: varchar("status", { length: 32 }).default("Pending").notNull(),
    fileUrl: text("file_url"),
    detectedMime: varchar("detected_mime", { length: 120 }),
    rejectionNote: text("rejection_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("case_checklist_items_organization_id_idx").on(table.organizationId),
    index("case_checklist_items_case_id_idx").on(table.caseId),
  ]
);

export const caseHistory = pgTable(
  "case_history",
  {
    id: serial("id").primaryKey(),
    organizationId: integer("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    caseId: integer("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    fromStage: varchar("from_stage", { length: 40 }),
    toStage: varchar("to_stage", { length: 40 }).notNull(),
    remark: text("remark"),
    changedByName: varchar("changed_by_name", { length: 120 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("case_history_organization_id_idx").on(table.organizationId),
    index("case_history_case_id_idx").on(table.caseId),
  ]
);

export const casesRelations = relations(cases, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [cases.organizationId],
    references: [organizations.id],
  }),
  client: one(clients, {
    fields: [cases.clientId],
    references: [clients.id],
  }),
  assignedStaff: one(users, {
    fields: [cases.assignedStaffId],
    references: [users.id],
  }),
  checklistItems: many(caseChecklistItems),
  history: many(caseHistory),
}));

export const caseChecklistItemsRelations = relations(caseChecklistItems, ({ one }) => ({
  organization: one(organizations, {
    fields: [caseChecklistItems.organizationId],
    references: [organizations.id],
  }),
  case: one(cases, {
    fields: [caseChecklistItems.caseId],
    references: [cases.id],
  }),
}));

export const caseHistoryRelations = relations(caseHistory, ({ one }) => ({
  organization: one(organizations, {
    fields: [caseHistory.organizationId],
    references: [organizations.id],
  }),
  case: one(cases, {
    fields: [caseHistory.caseId],
    references: [cases.id],
  }),
}));
