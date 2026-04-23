import { Link, useSearch } from "wouter";
import { useState, useMemo } from "react";
import { Plus, Search, Filter, ChevronDown, ChevronUp, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useListPlayers, useDeletePlayer, getListPlayersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  scouted: { label: "Monitorado", className: "bg-blue-100 text-blue-800" },
  monitored: { label: "Para Contratar", className: "bg-green-100 text-green-800" },
  our_player: { label: "Nosso Jogador", className: "bg-purple-100 text-purple-800" },
};

interface KpiField { key: string; label: string; suffix?: string }

interface KpiGroupDef {
  id: string;
  label: string;
  dbKey: string;
  fields: KpiField[];
}

const KPI_GROUPS: KpiGroupDef[] = [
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
    id: "kpi1x1", label: "1x1", dbKey: "kpi1x1",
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

type KpiFilters = Record<string, { min: string; max: string }>;

function getKpi(player: Record<string, unknown>, groupDbKey: string, fieldKey: string): number | null {
  const group = player[groupDbKey] as Record<string, number> | null;
  if (!group) return null;
  const v = group[fieldKey];
  return typeof v === "number" ? v : null;
}

export default function Players() {
  const search = useSearch();
  const urlParams = new URLSearchParams(search);
  const [statusFilter, setStatusFilter] = useState<string>(urlParams.get("status") ?? "all");
  const [nameSearch, setNameSearch] = useState("");
  const [activeKpiGroup, setActiveKpiGroup] = useState<string | null>(null);
  const [kpiFilters, setKpiFilters] = useState<KpiFilters>({});
  const [showFilters, setShowFilters] = useState(false);

  const contractExpiring = urlParams.get("contractExpiring") === "true";
  const queryParams: Record<string, unknown> = {};
  if (statusFilter !== "all") queryParams.status = statusFilter;
  if (contractExpiring) queryParams.contractExpiring = true;

  const { data: players, isLoading } = useListPlayers(queryParams as Parameters<typeof useListPlayers>[0]);
  const deletePlayer = useDeletePlayer();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const activeGroup = KPI_GROUPS.find((g) => g.id === activeKpiGroup) ?? null;

  const filtered = useMemo(() => {
    let list = players ?? [];
    if (nameSearch) list = list.filter((p) => p.name.toLowerCase().includes(nameSearch.toLowerCase()));

    // Apply KPI filters
    if (activeGroup) {
      for (const field of activeGroup.fields) {
        const f = kpiFilters[field.key];
        if (!f) continue;
        const minVal = f.min !== "" ? parseFloat(f.min) : null;
        const maxVal = f.max !== "" ? parseFloat(f.max) : null;
        if (minVal === null && maxVal === null) continue;
        list = list.filter((p) => {
          const val = getKpi(p as unknown as Record<string, unknown>, activeGroup.dbKey, field.key);
          if (val === null) return false;
          if (minVal !== null && val < minVal) return false;
          if (maxVal !== null && val > maxVal) return false;
          return true;
        });
      }
    }
    return list;
  }, [players, nameSearch, activeGroup, kpiFilters]);

  const handleDelete = (id: number, name: string) => {
    if (!confirm(`Remover o jogador "${name}"?`)) return;
    deletePlayer.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPlayersQueryKey() });
        toast({ title: "Jogador removido" });
      },
      onError: () => toast({ title: "Erro ao remover jogador", variant: "destructive" }),
    });
  };

  const setKpiFilter = (fieldKey: string, side: "min" | "max", value: string) => {
    setKpiFilters((prev) => ({
      ...prev,
      [fieldKey]: { ...prev[fieldKey] ?? { min: "", max: "" }, [side]: value },
    }));
  };

  const clearKpiFilters = () => setKpiFilters({});

  const activeFilterCount = Object.values(kpiFilters).filter((f) => f.min !== "" || f.max !== "").length;

  return (
    <div className="p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Base de Jogadores</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {contractExpiring ? "Jogadores com contratos vencendo" : "Todos os jogadores cadastrados"}
          </p>
        </div>
        <Link href="/players/new">
          <Button data-testid="button-new-player">
            <Plus className="w-4 h-4 mr-2" />
            Novo Jogador
          </Button>
        </Link>
      </div>

      {/* Base filters */}
      <div className="flex gap-3 flex-wrap items-center">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-muted-foreground" />
          <Input data-testid="input-search-player" className="pl-8 w-52" placeholder="Buscar jogador..." value={nameSearch} onChange={(e) => setNameSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger data-testid="select-status-filter" className="w-44">
            <Filter className="w-3.5 h-3.5 mr-2" />
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status</SelectItem>
            <SelectItem value="scouted">Monitorado</SelectItem>
            <SelectItem value="monitored">Para Contratar</SelectItem>
            <SelectItem value="our_player">Nosso Jogador</SelectItem>
          </SelectContent>
        </Select>
        <Badge variant="secondary" className="self-center">{filtered.length} jogadores</Badge>
      </div>

      {/* KPI group tabs */}
      <div className="flex gap-1 flex-wrap border-b border-border pb-0">
        <button
          onClick={() => { setActiveKpiGroup(null); clearKpiFilters(); }}
          className={`px-3 py-1.5 text-xs font-medium rounded-t-md border-b-2 transition-colors ${
            activeKpiGroup === null
              ? "border-primary text-primary bg-primary/5"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Geral
        </button>
        {KPI_GROUPS.map((g) => (
          <button
            key={g.id}
            onClick={() => { setActiveKpiGroup(g.id); setShowFilters(false); clearKpiFilters(); }}
            className={`px-3 py-1.5 text-xs font-medium rounded-t-md border-b-2 transition-colors ${
              activeKpiGroup === g.id
                ? "border-primary text-primary bg-primary/5"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {g.label}
          </button>
        ))}
        {activeGroup && (
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`ml-auto flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-t-md transition-colors ${
              activeFilterCount > 0 ? "text-primary" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filtros {activeFilterCount > 0 && <span className="bg-primary text-primary-foreground rounded-full w-4 h-4 flex items-center justify-center text-[10px]">{activeFilterCount}</span>}
          </button>
        )}
      </div>

      {/* KPI filters panel */}
      {activeGroup && showFilters && (
        <div className="rounded-lg border border-border bg-muted/30 p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Filtros — {activeGroup.label}</p>
            {activeFilterCount > 0 && (
              <button onClick={clearKpiFilters} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                <X className="w-3 h-3" /> Limpar filtros
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {activeGroup.fields.map((field) => (
              <div key={field.key} className="space-y-1">
                <p className="text-[11px] font-medium text-foreground">{field.label}{field.suffix ? ` (${field.suffix})` : ""}</p>
                <div className="flex gap-1">
                  <Input
                    type="number"
                    placeholder="Mín"
                    className="h-7 text-xs"
                    value={kpiFilters[field.key]?.min ?? ""}
                    onChange={(e) => setKpiFilter(field.key, "min", e.target.value)}
                  />
                  <Input
                    type="number"
                    placeholder="Máx"
                    className="h-7 text-xs"
                    value={kpiFilters[field.key]?.max ?? ""}
                    onChange={(e) => setKpiFilter(field.key, "max", e.target.value)}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Table */}
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground border border-dashed rounded-xl">
          <p className="text-sm">Nenhum jogador encontrado.</p>
          <Link href="/players/new"><Button variant="link" className="mt-1 text-sm">Cadastrar jogador</Button></Link>
        </div>
      ) : (
        <div className="rounded-xl border border-border overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50 border-b border-border">
                <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap">Nome</th>
                <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap">Posição</th>
                <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap hidden md:table-cell">Clube</th>
                <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap hidden lg:table-cell">Liga</th>
                <th className="text-center px-3 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap">Idade</th>
                <th className="text-center px-3 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap hidden md:table-cell">Min.</th>
                <th className="text-center px-3 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap hidden md:table-cell">Part.</th>
                <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap">Status</th>
                {activeGroup
                  ? activeGroup.fields.map((f) => (
                      <th key={f.key} className="text-right px-3 py-2.5 text-xs font-semibold text-primary whitespace-nowrap">
                        {f.label}
                      </th>
                    ))
                  : null}
                <th className="text-right px-3 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p, i) => (
                <tr
                  key={p.id}
                  data-testid={`row-player-${p.id}`}
                  className={`border-b border-border last:border-0 transition-colors hover:bg-muted/20 ${i % 2 === 0 ? "" : "bg-muted/10"}`}
                >
                  <td className="px-3 py-2.5">
                    <Link href={`/players/${p.id}`}>
                      <span className="font-medium text-foreground hover:text-primary cursor-pointer whitespace-nowrap">{p.name}</span>
                    </Link>
                    {p.nationality && <p className="text-[10px] text-muted-foreground">{p.nationality}</p>}
                  </td>
                  <td className="px-3 py-2.5 text-muted-foreground whitespace-nowrap">{p.position ?? "—"}</td>
                  <td className="px-3 py-2.5 text-muted-foreground whitespace-nowrap hidden md:table-cell">{p.club ?? "—"}</td>
                  <td className="px-3 py-2.5 text-muted-foreground whitespace-nowrap hidden lg:table-cell">{(p as { leagueName?: string | null }).leagueName ?? "—"}</td>
                  <td className="px-3 py-2.5 text-center text-muted-foreground">{p.age ?? "—"}</td>
                  <td className="px-3 py-2.5 text-center text-muted-foreground hidden md:table-cell">{(p as { minutesPlayed?: number | null }).minutesPlayed ?? "—"}</td>
                  <td className="px-3 py-2.5 text-center text-muted-foreground hidden md:table-cell">{(p as { matchesPlayed?: number | null }).matchesPlayed ?? "—"}</td>
                  <td className="px-3 py-2.5">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${STATUS_LABELS[p.status]?.className}`}>
                      {STATUS_LABELS[p.status]?.label}
                    </span>
                  </td>
                  {activeGroup
                    ? activeGroup.fields.map((f) => {
                        const val = getKpi(p as unknown as Record<string, unknown>, activeGroup.dbKey, f.key);
                        return (
                          <td key={f.key} className="px-3 py-2.5 text-right font-mono text-xs">
                            {val !== null ? (
                              <span className="text-foreground font-semibold">{val}{f.suffix ?? ""}</span>
                            ) : (
                              <span className="text-muted-foreground/40">—</span>
                            )}
                          </td>
                        );
                      })
                    : null}
                  <td className="px-3 py-2.5 text-right">
                    <div className="flex gap-1 justify-end">
                      <Link href={`/players/${p.id}/edit`}>
                        <Button data-testid={`button-edit-player-${p.id}`} variant="ghost" size="sm" className="h-7 px-2 text-xs">Editar</Button>
                      </Link>
                      <Button
                        data-testid={`button-delete-player-${p.id}`}
                        variant="ghost" size="sm" className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                        onClick={() => handleDelete(p.id, p.name)}
                      >
                        Remover
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
