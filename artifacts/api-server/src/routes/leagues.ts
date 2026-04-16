import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, leaguesTable, playersTable } from "@workspace/db";
import {
  CreateLeagueBody,
  ListLeaguesQueryParams,
  ImportLeagueCsvBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/leagues", async (req, res): Promise<void> => {
  const params = ListLeaguesQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { country, type } = params.data;

  const allLeagues = await db.select().from(leaguesTable).orderBy(leaguesTable.country, leaguesTable.name);

  const playerCounts = await db
    .select({ leagueId: playersTable.leagueId, count: sql<number>`count(*)::int` })
    .from(playersTable)
    .groupBy(playersTable.leagueId);

  const countMap = new Map(playerCounts.map((r) => [r.leagueId, r.count]));

  let result = allLeagues.map((l) => ({ ...l, playerCount: countMap.get(l.id) ?? 0 }));

  if (country) result = result.filter((l) => l.country.toLowerCase().includes(country.toLowerCase()));
  if (type) result = result.filter((l) => l.type === type);

  res.json(result);
});

router.post("/leagues", async (req, res): Promise<void> => {
  const parsed = CreateLeagueBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [league] = await db.insert(leaguesTable).values({
    name: parsed.data.name,
    country: parsed.data.country,
    type: parsed.data.type,
    logoUrl: parsed.data.logoUrl ?? null,
    season: parsed.data.season ?? null,
  }).returning();

  res.status(201).json({ ...league, playerCount: 0 });
});

router.get("/leagues/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [league] = await db.select().from(leaguesTable).where(eq(leaguesTable.id, id));
  if (!league) { res.status(404).json({ error: "League not found" }); return; }

  const players = await db.select().from(playersTable).where(eq(playersTable.leagueId, id));

  res.json({ ...league, playerCount: players.length, players });
});

router.put("/leagues/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = CreateLeagueBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [league] = await db.update(leaguesTable).set({
    name: parsed.data.name,
    country: parsed.data.country,
    type: parsed.data.type,
    logoUrl: parsed.data.logoUrl ?? null,
    season: parsed.data.season ?? null,
    updatedAt: new Date(),
  }).where(eq(leaguesTable.id, id)).returning();

  if (!league) { res.status(404).json({ error: "League not found" }); return; }

  const count = await db.select({ count: sql<number>`count(*)::int` }).from(playersTable).where(eq(playersTable.leagueId, id));
  res.json({ ...league, playerCount: count[0]?.count ?? 0 });
});

router.delete("/leagues/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  await db.delete(leaguesTable).where(eq(leaguesTable.id, id));
  res.sendStatus(204);
});

router.post("/leagues/:id/import-csv", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = ImportLeagueCsvBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const lines = parsed.data.csvData.trim().split("\n");
  if (lines.length < 2) {
    res.json({ imported: 0, skipped: 0, errors: ["CSV must have header and at least one row"] });
    return;
  }

  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase().replace(/"/g, ""));
  const errors: string[] = [];
  let imported = 0;
  let skipped = 0;

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(",").map((v) => v.trim().replace(/"/g, ""));
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => { row[h] = values[idx] ?? ""; });

    const name = row["player"] || row["name"] || row["nome"] || row["jugador"];
    if (!name) { skipped++; continue; }

    try {
      await db.insert(playersTable).values({
        name,
        position: row["position"] || row["posição"] || row["posicion"] || null,
        nationality: row["nationality"] || row["nationality"] || row["nacionalidade"] || null,
        age: row["age"] ? parseInt(row["age"], 10) : null,
        club: row["team"] || row["club"] || row["clube"] || null,
        leagueId: id,
        status: "scouted",
        marketValue: row["market value"] || row["valor"] ? parseFloat((row["market value"] || row["valor"]).replace(/[^0-9.]/g, "")) || null : null,
      });
      imported++;
    } catch {
      errors.push(`Row ${i + 1}: failed to import "${name}"`);
      skipped++;
    }
  }

  res.json({ imported, skipped, errors });
});

export default router;
