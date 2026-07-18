import { pgTable, serial, integer, real, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const logActionEnum = pgEnum("log_action", ["accepted", "rejected", "reclassified"]);

export const validationLogsTable = pgTable("validation_logs", {
  id: serial("id").primaryKey(),
  entryId: integer("entry_id").notNull(),
  matchedEntryId: integer("matched_entry_id"),
  action: logActionEnum("action").notNull(),
  similarityScore: real("similarity_score").notNull().default(0),
  reason: text("reason"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertValidationLogSchema = createInsertSchema(validationLogsTable).omit({
  id: true,
  createdAt: true,
});

export type InsertValidationLog = z.infer<typeof insertValidationLogSchema>;
export type ValidationLog = typeof validationLogsTable.$inferSelect;
