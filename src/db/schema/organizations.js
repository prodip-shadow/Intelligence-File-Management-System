import {
  pgTable,
  serial,
  integer,
  varchar,
  text,
  boolean,
  jsonb,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm/_relations";

export const organizations = pgTable(
  "organizations",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 160 }).notNull(),
    slug: varchar("slug", { length: 120 }).notNull().unique(),
    sector: varchar("sector", { length: 32 }).default("travel").notNull(),
    currency: varchar("currency", { length: 12 }).default("BDT").notNull(),
    logoUrl: text("logo_url"),
    brandColor: varchar("brand_color", { length: 32 }).default("#0f172a"),
    plan: varchar("plan", { length: 32 }).default("starter").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("organizations_sector_idx").on(table.sector)]
);

export const roles = pgTable(
  "roles",
  {
    id: serial("id").primaryKey(),
    organizationId: integer("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 80 }).notNull(),
    permissions: jsonb("permissions").default([]).notNull(),
    isOwner: boolean("is_owner").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("roles_organization_id_idx").on(table.organizationId)]
);

export const organizationsRelations = relations(organizations, ({ many }) => ({
  roles: many(roles),
}));

export const rolesRelations = relations(roles, ({ one }) => ({
  organization: one(organizations, {
    fields: [roles.organizationId],
    references: [organizations.id],
  }),
}));
