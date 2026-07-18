import { pgTable, serial, text, integer, real, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const entryStatusEnum = pgEnum("entry_status", ["unique", "redundant", "false_positive"]);

export const entriesTable = pgTable("entries", {
  id: serial("id").primaryKey(),
  content: text("content").notNull(),
  contentHash: text("content_hash").notNull(),
  category: text("category").notNull(),
  source: text("source").notNull(),
  status: entryStatusEnum("status").notNull().default("unique"),
  similarityScore: real("similarity_score"),
  matchedEntryId: integer("matched_entry_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertEntrySchema = createInsertSchema(entriesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertEntry = z.infer<typeof insertEntrySchema>;
export type Entry = typeof entriesTable.$inferSelect;
