import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, pipelineTable, playersTable } from "@workspace/db";
import { CreatePipelineEntryBody } from "@workspace/api-zod";

const router: IRouter = Router();

async function enrichEntry(entry: typeof pipelineTable.$inferSelect) {
  const [player] = await db.select().from(playersTable).where(eq(playersTable.id, entry.playerId));
  return { ...entry, playerName: player?.name ?? "Unknown" };
}

router.get("/pipeline", async (_req, res): Promise<void> => {
  const entries = await db.select().from(pipelineTable).orderBy(pipelineTable.updatedAt);
  const enriched = await Promise.all(entries.map(enrichEntry));
  res.json(enriched);
});

router.post("/pipeline", async (req, res): Promise<void> => {
  const parsed = CreatePipelineEntryBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [entry] = await db.insert(pipelineTable).values({
    playerId: parsed.data.playerId,
    stage: parsed.data.stage,
    notes: parsed.data.notes ?? null,
  }).returning();

  res.status(201).json(await enrichEntry(entry));
});

router.put("/pipeline/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = CreatePipelineEntryBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [entry] = await db.update(pipelineTable).set({
    playerId: parsed.data.playerId,
    stage: parsed.data.stage,
    notes: parsed.data.notes ?? null,
    updatedAt: new Date(),
  }).where(eq(pipelineTable.id, id)).returning();

  if (!entry) { res.status(404).json({ error: "Pipeline entry not found" }); return; }

  res.json(await enrichEntry(entry));
});

router.delete("/pipeline/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  await db.delete(pipelineTable).where(eq(pipelineTable.id, id));
  res.sendStatus(204);
});

export default router;
