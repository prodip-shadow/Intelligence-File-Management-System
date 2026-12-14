import {
  pgTable,
  serial,
  integer,
  varchar,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm/_relations";
import { organizations } from "./organizations.js";
import { users } from "./users.js";

export const clients = pgTable(
  "clients",
  {
    id: serial("id").primaryKey(),
    organizationId: integer("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    fullName: varchar("full_name", { length: 160 }).notNull(),
    phone: varchar("phone", { length: 40 }),
    normalizedPhone: varchar("normalized_phone", { length: 40 }),
    passportNumber: varchar("passport_number", { length: 64 }),
    passportExpiry: timestamp("passport_expiry", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("clients_organization_id_idx").on(table.organizationId),
    index("clients_user_id_idx").on(table.userId),
    index("clients_normalized_phone_idx").on(table.organizationId, table.normalizedPhone),
    index("clients_passport_number_idx").on(table.organizationId, table.passportNumber),
  ]
);

export const clientsRelations = relations(clients, ({ one }) => ({
  organization: one(organizations, {
    fields: [clients.organizationId],
    references: [organizations.id],
  }),
  user: one(users, {
    fields: [clients.userId],
    references: [users.id],
  }),
}));
