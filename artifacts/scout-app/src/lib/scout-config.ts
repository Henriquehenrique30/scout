export const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  scouted: { label: "Monitorado", className: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300" },
  monitored: { label: "Para Contratar", className: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300" },
  our_player: { label: "Nosso Jogador", className: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300" },
};

export interface KpiField { key: string; label: string; suffix?: string }
export interface KpiGroupDef { id: string; label: string; dbKey: string; fields: KpiField[] }

export const KPI_GROUPS: KpiGroupDef[] = [
  {
    id: "kpiAttack", label: "Ataque", dbKey: "kpiAttack",
    fields: [
      { key: "goals90", label: "Golos/90" },
      { key: "xg90", label: "xG/90" },
      { key: "shots90", label: "Remates/90" },
      { key: "shotsOnTargetPct", label: "Remates baliza", suffix: "%" },
      { key: "touchesArea90", label: "Toques área/90" },
    ],
  },
  {
    id: "kpiCreation", label: "Criação", dbKey: "kpiCreation",
    fields: [
      { key: "assists90", label: "Assist./90" },
      { key: "xA90", label: "xA/90" },
      { key: "keyPasses90", label: "Passes chave/90" },
      { key: "crosses90", label: "Cruzamentos/90" },
      { key: "crossesAccuratePct", label: "Cruz. certos", suffix: "%" },
      { key: "penAreaPasses90", label: "Passes área/90" },
    ],
  },
  {
    id: "kpiPasses", label: "Passes", dbKey: "kpiPasses",
    fields: [
      { key: "passes90", label: "Passes/90" },
      { key: "passesAccuratePct", label: "Passes certos", suffix: "%" },
      { key: "progressivePasses90", label: "Passes prog./90" },
      { key: "finalThirdPasses90", label: "P. terço final/90" },
      { key: "smartPasses90", label: "P. inteligentes/90" },
    ],
  },
  {
    id: "kpi1x1", label: "1×1", dbKey: "kpi1x1",
    fields: [
      { key: "dribbles90", label: "Dribles/90" },
      { key: "dribblesSuccessPct", label: "Dribles sucesso", suffix: "%" },
      { key: "offensiveDuels90", label: "Duelos of./90" },
      { key: "offensiveDuelsWonPct", label: "Duelos of. ganhos", suffix: "%" },
      { key: "progressiveRuns90", label: "Corridas prog./90" },
      { key: "accelerations90", label: "Acelerações/90" },
    ],
  },
  {
    id: "kpiDefense", label: "Defesa", dbKey: "kpiDefense",
    fields: [
      { key: "defensiveActions90", label: "Ações def./90" },
      { key: "interceptions90", label: "Interseções/90" },
      { key: "defensiveDuels90", label: "Duelos def./90" },
      { key: "defensiveDuelsWonPct", label: "Duelos def. ganhos", suffix: "%" },
      { key: "aerialDuels90", label: "Duelos aéreos/90" },
      { key: "aerialDuelsWonPct", label: "Aéreos ganhos", suffix: "%" },
    ],
  },
  {
    id: "kpiDiscipline", label: "Disciplina", dbKey: "kpiDiscipline",
    fields: [
      { key: "fouls90", label: "Faltas/90" },
      { key: "yellowCards90", label: "Amar./90" },
      { key: "redCards90", label: "Verm./90" },
    ],
  },
];

export type KpiFilters = Record<string, { min: string; max: string }>;

export function getKpi(player: Record<string, unknown>, groupDbKey: string, fieldKey: string): number | null {
  const group = player[groupDbKey] as Record<string, number> | null;
  if (!group) return null;
  const v = group[fieldKey];
  return typeof v === "number" ? v : null;
}

const POSITION_RULES: Array<{ test: (p: string) => boolean; className: string; dot: string }> = [
  { test: (p) => /guarda|goalkeeper|goleiro|\bGR\b|\bGK\b|\bGK\b/i.test(p), className: "bg-slate-200 text-slate-700", dot: "bg-slate-500" },
  { test: (p) => /defes.*central|centre.back|zagueiro|\bCB\b|\bDC\b/i.test(p), className: "bg-blue-100 text-blue-700", dot: "bg-blue-600" },
  { test: (p) => /lateral.*dir|right.back|\bLD\b|\bRB\b/i.test(p), className: "bg-sky-100 text-sky-700", dot: "bg-sky-500" },
  { test: (p) => /lateral.*esq|left.back|\bLE\b|\bLB\b/i.test(p), className: "bg-teal-100 text-teal-700", dot: "bg-teal-500" },
  { test: (p) => /lateral/i.test(p), className: "bg-cyan-100 text-cyan-700", dot: "bg-cyan-500" },
  { test: (p) => /defens|volante|\bDM\b|\bMD\b/i.test(p), className: "bg-yellow-100 text-yellow-700", dot: "bg-yellow-500" },
  { test: (p) => /meia.atacante|attacking.mid|\bAM\b|\bMEI\b/i.test(p), className: "bg-purple-100 text-purple-700", dot: "bg-purple-500" },
  { test: (p) => /meia|m[eé]dio|central.mid|\bCM\b|\bMC\b/i.test(p), className: "bg-orange-100 text-orange-700", dot: "bg-orange-500" },
  { test: (p) => /extremo.*dir|ponta.*dir|right.wing|\bRW\b|\bED\b/i.test(p), className: "bg-rose-100 text-rose-700", dot: "bg-rose-500" },
  { test: (p) => /extremo.*esq|ponta.*esq|left.wing|\bLW\b|\bEE\b/i.test(p), className: "bg-pink-100 text-pink-700", dot: "bg-pink-500" },
  { test: (p) => /extremo|winger|ala/i.test(p), className: "bg-fuchsia-100 text-fuchsia-700", dot: "bg-fuchsia-500" },
  { test: (p) => /avan[cç]ado|forward|striker|ponta.de.lança|\bAV\b|\bCA\b|\bCF\b|\bST\b/i.test(p), className: "bg-red-100 text-red-700", dot: "bg-red-600" },
  { test: (p) => /segundo.avançado|second.striker|\bSS\b/i.test(p), className: "bg-red-50 text-red-600", dot: "bg-red-400" },
];

export function getPositionStyle(pos: string | null): { className: string; dot: string } {
  if (!pos) return { className: "bg-gray-100 text-gray-600", dot: "bg-gray-400" };
  for (const rule of POSITION_RULES) {
    if (rule.test(pos)) return { className: rule.className, dot: rule.dot };
  }
  return { className: "bg-gray-100 text-gray-600", dot: "bg-gray-400" };
}

export function primaryPosition(pos: string | null | undefined): string | null {
  if (!pos) return null;
  return pos.split(",")[0].trim() || null;
}
