import { Router, type IRouter } from "express";
import { eq, and, lte, isNotNull } from "drizzle-orm";
import { db, playersTable, leaguesTable } from "@workspace/db";
import { CreatePlayerBody, ListPlayersQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

function enrichPlayer(player: typeof playersTable.$inferSelect, leagueName?: string | null) {
  return { ...player, leagueName: leagueName ?? null };
}

router.get("/players", async (req, res): Promise<void> => {
  const params = ListPlayersQueryParams.safeParse(req.query);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const { leagueId, status, position, contractExpiring } = params.data;

  const players = await db.select({
    player: playersTable,
    leagueName: leaguesTable.name,
  })
    .from(playersTable)
    .leftJoin(leaguesTable, eq(playersTable.leagueId, leaguesTable.id))
    .orderBy(playersTable.createdAt);

  let result = players.map(({ player, leagueName }) => enrichPlayer(player, leagueName));

  if (leagueId) result = result.filter((p) => p.leagueId === leagueId);
  if (status) result = result.filter((p) => p.status === status);
  if (position) result = result.filter((p) => p.position?.toLowerCase().includes(position.toLowerCase()));
  if (contractExpiring === true) {
    const oneYearFromNow = new Date();
    oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);
    result = result.filter((p) => {
      if (!p.contractUntil) return false;
      const contractDate = new Date(p.contractUntil);
      return contractDate <= oneYearFromNow;
    });
  }

  res.json(result);
});

router.post("/players", async (req, res): Promise<void> => {
  const parsed = CreatePlayerBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const rawBody = req.body as Record<string, unknown>;
  const foot = typeof rawBody.foot === "string" ? rawBody.foot : null;
  const source = typeof rawBody.source === "string" ? rawBody.source : "manual";

  const [player] = await db.insert(playersTable).values({
    name: parsed.data.name,
    nationality: parsed.data.nationality ?? null,
    position: parsed.data.position ?? null,
    age: parsed.data.age ?? null,
    leagueId: parsed.data.leagueId ?? null,
    club: parsed.data.club ?? null,
    contractUntil: parsed.data.contractUntil ?? null,
    status: parsed.data.status,
    source,
    foot,
    marketValue: parsed.data.marketValue ?? null,
    photoUrl: parsed.data.photoUrl ?? null,
    notes: parsed.data.notes ?? null,
    minutesPlayed: parsed.data.minutesPlayed ?? null,
    matchesPlayed: parsed.data.matchesPlayed ?? null,
    kpiAttack: parsed.data.kpiAttack ?? null,
    kpiCreation: parsed.data.kpiCreation ?? null,
    kpiPasses: parsed.data.kpiPasses ?? null,
    kpi1x1: parsed.data.kpi1x1 ?? null,
    kpiDefense: parsed.data.kpiDefense ?? null,
    kpiDiscipline: parsed.data.kpiDiscipline ?? null,
  }).returning();

  let leagueName = null;
  if (player.leagueId) {
    const [league] = await db.select().from(leaguesTable).where(eq(leaguesTable.id, player.leagueId));
    leagueName = league?.name ?? null;
  }

  res.status(201).json(enrichPlayer(player, leagueName));
});

router.get("/players/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const result = await db.select({ player: playersTable, leagueName: leaguesTable.name })
    .from(playersTable)
    .leftJoin(leaguesTable, eq(playersTable.leagueId, leaguesTable.id))
    .where(eq(playersTable.id, id));

  if (!result.length) { res.status(404).json({ error: "Player not found" }); return; }

  res.json(enrichPlayer(result[0].player, result[0].leagueName));
});

router.put("/players/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = CreatePlayerBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [player] = await db.update(playersTable).set({
    name: parsed.data.name,
    nationality: parsed.data.nationality ?? null,
    position: parsed.data.position ?? null,
    age: parsed.data.age ?? null,
    leagueId: parsed.data.leagueId ?? null,
    club: parsed.data.club ?? null,
    contractUntil: parsed.data.contractUntil ?? null,
    status: parsed.data.status,
    marketValue: parsed.data.marketValue ?? null,
    photoUrl: parsed.data.photoUrl ?? null,
    notes: parsed.data.notes ?? null,
    minutesPlayed: parsed.data.minutesPlayed ?? null,
    matchesPlayed: parsed.data.matchesPlayed ?? null,
    kpiAttack: parsed.data.kpiAttack ?? null,
    kpiCreation: parsed.data.kpiCreation ?? null,
    kpiPasses: parsed.data.kpiPasses ?? null,
    kpi1x1: parsed.data.kpi1x1 ?? null,
    kpiDefense: parsed.data.kpiDefense ?? null,
    kpiDiscipline: parsed.data.kpiDiscipline ?? null,
    updatedAt: new Date(),
  }).where(eq(playersTable.id, id)).returning();

  if (!player) { res.status(404).json({ error: "Player not found" }); return; }

  let leagueName = null;
  if (player.leagueId) {
    const [league] = await db.select().from(leaguesTable).where(eq(leaguesTable.id, player.leagueId));
    leagueName = league?.name ?? null;
  }

  res.json(enrichPlayer(player, leagueName));
});

router.patch("/players/:id/status", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { status, source } = req.body as { status: string | null; source?: string };
  const [player] = await db.update(playersTable).set({ status, ...(source !== undefined ? { source } : {}), updatedAt: new Date() })
    .where(eq(playersTable.id, id)).returning();
  if (!player) { res.status(404).json({ error: "Player not found" }); return; }
  res.json(player);
});

router.delete("/players/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  await db.delete(playersTable).where(eq(playersTable.id, id));
  res.sendStatus(204);
});

export default router;
