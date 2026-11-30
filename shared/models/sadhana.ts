import { bigint, jsonb, pgTable, timestamp, uniqueIndex, varchar } from "drizzle-orm/pg-core";

export const sadhanaUsers = pgTable(
  "sadhana_users",
  {
    id: varchar("id", { length: 32 }).primaryKey(),
    provider: varchar("provider", { length: 10 }).notNull(),
    subject: varchar("subject", { length: 255 }).notNull(),
    displayName: varchar("display_name", { length: 60 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  table => [uniqueIndex("sadhana_users_identity").on(table.provider, table.subject)],
);

export const sadhanaSnapshots = pgTable("sadhana_snapshots", {
  userId: varchar("user_id", { length: 32 })
    .primaryKey()
    .references(() => sadhanaUsers.id, { onDelete: "cascade" }),
  state: jsonb("state").notNull(),
  summary: jsonb("summary").notNull(),
  updatedAt: bigint("updated_at", { mode: "number" }).notNull(),
  syncedAt: timestamp("synced_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sadhanaShares = pgTable("sadhana_shares", {
  id: varchar("id", { length: 32 }).primaryKey(),
  userId: varchar("user_id", { length: 32 })
    .notNull()
    .references(() => sadhanaUsers.id, { onDelete: "cascade" }),
  activityId: varchar("activity_id", { length: 40 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
});

export const sadhanaReminders = pgTable("sadhana_reminders", {
  deviceId: varchar("device_id", { length: 64 }).primaryKey(),
  userId: varchar("user_id", { length: 32 })
    .notNull()
    .references(() => sadhanaUsers.id, { onDelete: "cascade" }),
  time: varchar("time", { length: 5 }).notNull(),
  timezone: varchar("timezone", { length: 64 }).notNull(),
  lang: varchar("lang", { length: 2 }).notNull(),
  lastSentDay: varchar("last_sent_day", { length: 10 }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
