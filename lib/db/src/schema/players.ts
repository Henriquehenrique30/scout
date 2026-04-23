import { pgTable, serial, text, integer, real, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const playersTable = pgTable("players", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  nationality: text("nationality"),
  position: text("position"),
  age: integer("age"),
  leagueId: integer("league_id"),
  club: text("club"),
  contractUntil: text("contract_until"),
  status: text("status"),
  marketValue: real("market_value"),
  photoUrl: text("photo_url"),
  notes: text("notes"),
  foot: text("foot"),
  minutesPlayed: integer("minutes_played"),
  matchesPlayed: integer("matches_played"),
  source: text("source"),
  kpiAttack: jsonb("kpi_attack"),
  kpiCreation: jsonb("kpi_creation"),
  kpiPasses: jsonb("kpi_passes"),
  kpi1x1: jsonb("kpi_1x1"),
  kpiDefense: jsonb("kpi_defense"),
  kpiDiscipline: jsonb("kpi_discipline"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertPlayerSchema = createInsertSchema(playersTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertPlayer = z.infer<typeof insertPlayerSchema>;
export type Player = typeof playersTable.$inferSelect;
