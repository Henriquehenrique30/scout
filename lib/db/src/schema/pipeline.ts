import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const pipelineTable = pgTable("pipeline", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").notNull(),
  stage: text("stage").notNull().default("interest"),
  notes: text("notes"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertPipelineSchema = createInsertSchema(pipelineTable).omit({ id: true, updatedAt: true });
export type InsertPipeline = z.infer<typeof insertPipelineSchema>;
export type Pipeline = typeof pipelineTable.$inferSelect;
