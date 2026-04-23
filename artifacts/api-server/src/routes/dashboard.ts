import { Router, type IRouter } from "express";
import { eq, sql, desc, isNotNull } from "drizzle-orm";
import { db, leaguesTable, playersTable, pipelineTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const [wyscoutCount] = await db.select({ count: sql<number>`count(*)::int` }).from(leaguesTable).where(eq(leaguesTable.type, "wyscout"));
  const [baseCount] = await db.select({ count: sql<number>`count(*)::int` }).from(leaguesTable).where(eq(leaguesTable.type, "base"));
  const [totalPlayers] = await db.select({ count: sql<number>`count(*)::int` }).from(playersTable);
  const [monitored] = await db.select({ count: sql<number>`count(*)::int` }).from(playersTable).where(eq(playersTable.status, "monitored"));
  const [ours] = await db.select({ count: sql<number>`count(*)::int` }).from(playersTable).where(eq(playersTable.status, "our_player"));

  const oneYearFromNow = new Date();
  oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);
  const isoDate = oneYearFromNow.toISOString().split("T")[0];
  const [expiring] = await db.select({ count: sql<number>`count(*)::int` }).from(playersTable)
    .where(sql`contract_until IS NOT NULL AND contract_until <= ${isoDate}`);

  const pipeline = await db.select().from(pipelineTable);
  const pipelineByStage: Record<string, number> = {};
  pipeline.forEach((p) => {
    pipelineByStage[p.stage] = (pipelineByStage[p.stage] ?? 0) + 1;
  });

  res.json({
    totalWyscoutLeagues: wyscoutCount?.count ?? 0,
    totalBaseLeagues: baseCount?.count ?? 0,
    totalPlayers: totalPlayers?.count ?? 0,
    monitoredPlayers: monitored?.count ?? 0,
    ourPlayers: ours?.count ?? 0,
    expiringContractsCount: expiring?.count ?? 0,
    pipelineByStage,
  });
});

router.get("/dashboard/expiring-contracts", async (_req, res): Promise<void> => {
  const oneYearFromNow = new Date();
  oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);
  const isoDate = oneYearFromNow.toISOString().split("T")[0];

  const players = await db.select().from(playersTable)
    .where(sql`contract_until IS NOT NULL AND contract_until <= ${isoDate}`)
    .orderBy(playersTable.contractUntil);

  res.json(players.map((p) => ({ ...p, leagueName: null })));
});

router.get("/dashboard/recent-players", async (_req, res): Promise<void> => {
  const players = await db.select().from(playersTable)
    .where(isNotNull(playersTable.status))
    .orderBy(desc(playersTable.createdAt))
    .limit(3);
  res.json(players.map((p) => ({ ...p, leagueName: null })));
});

export default router;
