import { Router, type IRouter } from "express";
import multer from "multer";
import * as XLSX from "xlsx";
import { eq, sql, and, isNull } from "drizzle-orm";
import { db, leaguesTable, playersTable } from "@workspace/db";
import { CreateLeagueBody, ListLeaguesQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

// ─── KPI column mapping from Excel header → (group, key) ────────────────────
type KpiGroup = "kpiAttack" | "kpiCreation" | "kpiPasses" | "kpi1x1" | "kpiDefense" | "kpiDiscipline";
interface KpiMapping { group: KpiGroup; key: string }

const KPI_HEADER_MAP: Record<string, KpiMapping> = {
  // Attack
  "Goals/90": { group: "kpiAttack", key: "goals90" },
  "Gols/90": { group: "kpiAttack", key: "goals90" },
  "Golos/90": { group: "kpiAttack", key: "goals90" },
  "xG/90": { group: "kpiAttack", key: "xg90" },
  "xG per 90": { group: "kpiAttack", key: "xg90" },
  "Golos esperados/90": { group: "kpiAttack", key: "xg90" },
  "Shots/90": { group: "kpiAttack", key: "shots90" },
  "Remates/90": { group: "kpiAttack", key: "shots90" },
  "Shots on target, %": { group: "kpiAttack", key: "shotsOnTargetPct" },
  "Remates à baliza, %": { group: "kpiAttack", key: "shotsOnTargetPct" },
  "Touches in box/90": { group: "kpiAttack", key: "touchesArea90" },
  "Toques na área/90": { group: "kpiAttack", key: "touchesArea90" },
  // Creation
  "Assists/90": { group: "kpiCreation", key: "assists90" },
  "Assistências/90": { group: "kpiCreation", key: "assists90" },
  "xA/90": { group: "kpiCreation", key: "xA90" },
  "xA per 90": { group: "kpiCreation", key: "xA90" },
  "Assistências esperadas/90": { group: "kpiCreation", key: "xA90" },
  "Key passes/90": { group: "kpiCreation", key: "keyPasses90" },
  "Passes chave/90": { group: "kpiCreation", key: "keyPasses90" },
  "Crosses/90": { group: "kpiCreation", key: "crosses90" },
  "Cruzamentos/90": { group: "kpiCreation", key: "crosses90" },
  "Accurate crosses, %": { group: "kpiCreation", key: "crossesAccuratePct" },
  "Cruzamentos certos, %": { group: "kpiCreation", key: "crossesAccuratePct" },
  "Passes to penalty area/90": { group: "kpiCreation", key: "penAreaPasses90" },
  "Passes para área de penálti/90": { group: "kpiCreation", key: "penAreaPasses90" },
  "Passes para a área de penálti/90": { group: "kpiCreation", key: "penAreaPasses90" },
  // Passes
  "Passes/90": { group: "kpiPasses", key: "passes90" },
  "Accurate passes, %": { group: "kpiPasses", key: "passesAccuratePct" },
  "Passes certos, %": { group: "kpiPasses", key: "passesAccuratePct" },
  "Progressive passes/90": { group: "kpiPasses", key: "progressivePasses90" },
  "Passes progressivos/90": { group: "kpiPasses", key: "progressivePasses90" },
  "Passes to final third/90": { group: "kpiPasses", key: "finalThirdPasses90" },
  "Passes para terço final/90": { group: "kpiPasses", key: "finalThirdPasses90" },
  "Smart passes/90": { group: "kpiPasses", key: "smartPasses90" },
  "Passes inteligentes/90": { group: "kpiPasses", key: "smartPasses90" },
  // 1x1
  "Dribbles/90": { group: "kpi1x1", key: "dribbles90" },
  "Dribles/90": { group: "kpi1x1", key: "dribbles90" },
  "Successful dribbles, %": { group: "kpi1x1", key: "dribblesSuccessPct" },
  "Dribles com sucesso, %": { group: "kpi1x1", key: "dribblesSuccessPct" },
  "Offensive duels/90": { group: "kpi1x1", key: "offensiveDuels90" },
  "Duelos ofensivos/90": { group: "kpi1x1", key: "offensiveDuels90" },
  "Offensive duels won, %": { group: "kpi1x1", key: "offensiveDuelsWonPct" },
  "Duelos ofensivos ganhos, %": { group: "kpi1x1", key: "offensiveDuelsWonPct" },
  "Progressive runs/90": { group: "kpi1x1", key: "progressiveRuns90" },
  "Corridas progressivas/90": { group: "kpi1x1", key: "progressiveRuns90" },
  "Accelerations/90": { group: "kpi1x1", key: "accelerations90" },
  "Acelerações/90": { group: "kpi1x1", key: "accelerations90" },
  // Defense
  "Successful defensive actions/90": { group: "kpiDefense", key: "defensiveActions90" },
  "Ações defensivas com êxito/90": { group: "kpiDefense", key: "defensiveActions90" },
  "Interceptions/90": { group: "kpiDefense", key: "interceptions90" },
  "Interseções/90": { group: "kpiDefense", key: "interceptions90" },
  "Defensive duels/90": { group: "kpiDefense", key: "defensiveDuels90" },
  "Duelos defensivos/90": { group: "kpiDefense", key: "defensiveDuels90" },
  "Defensive duels won, %": { group: "kpiDefense", key: "defensiveDuelsWonPct" },
  "Duelos defensivos ganhos, %": { group: "kpiDefense", key: "defensiveDuelsWonPct" },
  "Aerial duels/90": { group: "kpiDefense", key: "aerialDuels90" },
  "Duelos aéreos/90": { group: "kpiDefense", key: "aerialDuels90" },
  "Duelos aérios/90": { group: "kpiDefense", key: "aerialDuels90" },
  "Aerial duels won, %": { group: "kpiDefense", key: "aerialDuelsWonPct" },
  "Duelos aéreos ganhos, %": { group: "kpiDefense", key: "aerialDuelsWonPct" },
  // Discipline
  "Fouls/90": { group: "kpiDiscipline", key: "fouls90" },
  "Faltas/90": { group: "kpiDiscipline", key: "fouls90" },
  "Yellow cards/90": { group: "kpiDiscipline", key: "yellowCards90" },
  "Cartões amarelos/90": { group: "kpiDiscipline", key: "yellowCards90" },
  "Red cards/90": { group: "kpiDiscipline", key: "redCards90" },
  "Cartões vermelhos/90": { group: "kpiDiscipline", key: "redCards90" },
};

function toNum(v: unknown): number | null {
  if (v === null || v === undefined || v === "" || v === "-") return null;
  const n = typeof v === "number" ? v : parseFloat(String(v).replace(",", "."));
  return isNaN(n) ? null : n;
}

function toInt(v: unknown): number | null {
  const n = toNum(v);
  return n === null ? null : Math.round(n);
}

// ─── Routes ──────────────────────────────────────────────────────────────────

router.get("/leagues", async (req, res): Promise<void> => {
  const params = ListLeaguesQueryParams.safeParse(req.query);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const { country, type } = params.data;
  const allLeagues = await db.select().from(leaguesTable).orderBy(leaguesTable.country, leaguesTable.name);
  const playerCounts = await db
    .select({ leagueId: playersTable.leagueId, count: sql<number>`count(*)::int` })
    .from(playersTable).groupBy(playersTable.leagueId);

  const countMap = new Map(playerCounts.map((r) => [r.leagueId, r.count]));
  let result = allLeagues.map((l) => ({ ...l, playerCount: countMap.get(l.id) ?? 0 }));
  if (country) result = result.filter((l) => l.country.toLowerCase().includes(country.toLowerCase()));
  if (type) result = result.filter((l) => l.type === type);
  res.json(result);
});

router.post("/leagues", async (req, res): Promise<void> => {
  const parsed = CreateLeagueBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [league] = await db.insert(leaguesTable).values({
    name: parsed.data.name, country: parsed.data.country, type: parsed.data.type,
    competitionLevel: parsed.data.competitionLevel ?? "profissional",
    logoUrl: parsed.data.logoUrl ?? null, season: parsed.data.season ?? null,
  }).returning();
  res.status(201).json({ ...league, playerCount: 0 });
});

router.get("/leagues/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [league] = await db.select().from(leaguesTable).where(eq(leaguesTable.id, id));
  if (!league) { res.status(404).json({ error: "League not found" }); return; }
  const players = await db.select().from(playersTable).where(eq(playersTable.leagueId, id));
  res.json({ ...league, playerCount: players.length, players });
});

router.put("/leagues/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const parsed = CreateLeagueBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [league] = await db.update(leaguesTable).set({
    name: parsed.data.name, country: parsed.data.country, type: parsed.data.type,
    competitionLevel: parsed.data.competitionLevel ?? "profissional",
    logoUrl: parsed.data.logoUrl ?? null, season: parsed.data.season ?? null, updatedAt: new Date(),
  }).where(eq(leaguesTable.id, id)).returning();
  if (!league) { res.status(404).json({ error: "League not found" }); return; }
  const count = await db.select({ count: sql<number>`count(*)::int` }).from(playersTable).where(eq(playersTable.leagueId, id));
  res.json({ ...league, playerCount: count[0]?.count ?? 0 });
});

router.delete("/leagues/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(leaguesTable).where(eq(leaguesTable.id, id));
  res.sendStatus(204);
});

// ─── XLSX Import ─────────────────────────────────────────────────────────────

router.post("/leagues/:id/import-xlsx", upload.single("file"), async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  if (!req.file) { res.status(400).json({ error: "No file uploaded" }); return; }

  const replace = req.query.replace === "true";
  if (replace) {
    await db.delete(playersTable).where(and(eq(playersTable.leagueId, id), isNull(playersTable.status)));
  }

  let rows: Record<string, unknown>[];
  try {
    const wb = XLSX.read(req.file.buffer, { type: "buffer" });
    const ws = wb.Sheets[wb.SheetNames[0]];
    rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: null });
  } catch {
    res.status(400).json({ error: "Could not parse XLSX file" });
    return;
  }

  if (rows.length === 0) { res.json({ imported: 0, skipped: 0, errors: [] }); return; }

  // Log detected headers for debugging
  const detectedHeaders = Object.keys(rows[0]);
  console.log("[xlsx-import] Headers found:", detectedHeaders);
  const keyFields = ["Jogador","Player","Equipa","Team","Naturalidade","Nationality","Pé","Foot","Minutos jogados:","Minutos jogados","Minutes played","Partidas jogadas","Matches played","Posição","Position","Age","Idade"];
  const matchedHeaders = keyFields.filter(h => detectedHeaders.includes(h));
  const unmatchedFields = keyFields.filter(h => !detectedHeaders.includes(h));
  console.log("[xlsx-import] Matched key headers:", matchedHeaders);
  console.log("[xlsx-import] Unmatched (will be empty):", unmatchedFields);

  const errors: string[] = [];
  let imported = 0;
  let skipped = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const name =
      (row["Jogador"] ?? row["Player"] ?? row["Nome"] ?? row["Name"] ?? row["player"] ?? row["name"]) as string | null;
    if (!name || String(name).trim() === "") { skipped++; continue; }

    // Build KPI objects
    const kpiAttack: Record<string, number> = {};
    const kpiCreation: Record<string, number> = {};
    const kpiPasses: Record<string, number> = {};
    const kpi1x1: Record<string, number> = {};
    const kpiDefense: Record<string, number> = {};
    const kpiDiscipline: Record<string, number> = {};
    const kpiMap = { kpiAttack, kpiCreation, kpiPasses, kpi1x1, kpiDefense, kpiDiscipline };

    for (const [header, val] of Object.entries(row)) {
      const mapping = KPI_HEADER_MAP[header];
      if (!mapping) continue;
      const n = toNum(val);
      if (n !== null) kpiMap[mapping.group][mapping.key] = n;
    }

    try {
      await db.insert(playersTable).values({
        name: String(name).trim(),
        position: (row["Position"] ?? row["Posição"] ?? row["Posicao"] ?? row["position"] ?? null) as string | null,
        nationality: (row["Naturalidade"] ?? row["Nationality"] ?? row["Nacionalidade"] ?? row["nationality"] ?? null) as string | null,
        age: toInt(row["Age"] ?? row["Idade"] ?? row["Idade"] ?? row["age"]),
        club: (row["Equipa"] ?? row["Team"] ?? row["Club"] ?? row["Clube"] ?? row["team"] ?? row["club"] ?? null) as string | null,
        foot: (row["Pé"] ?? row["Pé preferido"] ?? row["Foot"] ?? row["foot"] ?? null) as string | null,
        leagueId: id,
        status: null,
        minutesPlayed: toInt(row["Minutos jogados:"] ?? row["Minutos jogados"] ?? row["Minutes played"] ?? row["Min"] ?? row["minutes"]),
        matchesPlayed: toInt(row["Partidas jogadas"] ?? row["Matches played"] ?? row["Partidas"] ?? row["Apps"] ?? row["matches"]),
        marketValue: toNum(row["Market value"] ?? row["Valor de mercado"] ?? row["market_value"]),
        kpiAttack: Object.keys(kpiAttack).length > 0 ? kpiAttack : null,
        kpiCreation: Object.keys(kpiCreation).length > 0 ? kpiCreation : null,
        kpiPasses: Object.keys(kpiPasses).length > 0 ? kpiPasses : null,
        kpi1x1: Object.keys(kpi1x1).length > 0 ? kpi1x1 : null,
        kpiDefense: Object.keys(kpiDefense).length > 0 ? kpiDefense : null,
        kpiDiscipline: Object.keys(kpiDiscipline).length > 0 ? kpiDiscipline : null,
      });
      imported++;
    } catch (err) {
      errors.push(`Linha ${i + 2}: falha ao importar "${name}"`);
      skipped++;
    }
  }

  res.json({ imported, skipped, errors, detectedHeaders: detectedHeaders.slice(0, 30) });
});

// Keep legacy CSV endpoint for backwards compatibility
router.post("/leagues/:id/import-csv", async (req, res): Promise<void> => {
  res.status(410).json({ error: "CSV import removed. Use /import-xlsx with an .xlsx file." });
});

export default router;
