import { Link, useSearch } from "wouter";
import { useState, useMemo, useRef, useEffect } from "react";
import { Plus, Search, Filter, SlidersHorizontal, X, ChevronDown, Check, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Skeleton } from "@/components/ui/skeleton";
import { useListPlayers, useDeletePlayer, getListPlayersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { KPI_GROUPS, KpiFilters, getKpi, getPositionStyle, primaryPosition } from "@/lib/scout-config";

const AVATAR_COLORS = [
  "bg-blue-100 text-blue-700",
  "bg-green-100 text-green-700",
  "bg-purple-100 text-purple-700",
  "bg-rose-100 text-rose-700",
  "bg-amber-100 text-amber-700",
  "bg-cyan-100 text-cyan-700",
  "bg-indigo-100 text-indigo-700",
  "bg-teal-100 text-teal-700",
];

function playerAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function playerInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0]?.toUpperCase() ?? "?";
  return ((parts[0][0] ?? "") + (parts[parts.length - 1][0] ?? "")).toUpperCase();
}

function PlayerAvatar({ name, photoUrl }: { name: string; photoUrl?: string | null }) {
  const color = playerAvatarColor(name);
  const initials = playerInitials(name);
  return (
    <div className={`w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center text-[10px] font-bold overflow-hidden ${photoUrl ? "" : color}`}>
      {photoUrl
        ? <img src={photoUrl} alt={name} className="w-full h-full object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
        : initials}
    </div>
  );
}

function PositionBadge({ position }: { position: string | null }) {
  const primary = primaryPosition(position);
  const { className } = getPositionStyle(primary);
  return (
    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${className}`}>
      {primary ?? "—"}
    </span>
  );
}

function PositionFilterDropdown({
  positions,
  selected,
  onChange,
}: {
  positions: string[];
  selected: string[];
  onChange: (positions: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const toggle = (pos: string) => {
    onChange(selected.includes(pos) ? selected.filter((p) => p !== pos) : [...selected, pos]);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`flex items-center gap-1.5 h-9 px-3 text-sm rounded-md border transition-colors
          ${selected.length > 0 ? "border-primary bg-primary/5 text-primary" : "border-input bg-background text-foreground hover:bg-muted"}`}
      >
        <Filter className="w-3.5 h-3.5" />
        Posição
        {selected.length > 0 && (
          <span className="bg-primary text-primary-foreground rounded-full w-4 h-4 flex items-center justify-center text-[10px] font-bold">{selected.length}</span>
        )}
        <ChevronDown className="w-3.5 h-3.5 ml-0.5 opacity-60" />
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 z-50 bg-popover border border-border rounded-lg shadow-lg py-1 min-w-44 max-h-72 overflow-y-auto">
          {selected.length > 0 && (
            <button
              className="w-full text-left px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted flex items-center gap-1.5"
              onClick={() => onChange([])}
            >
              <X className="w-3 h-3" /> Limpar seleção
            </button>
          )}
          {positions.map((pos) => {
            const { className, dot } = getPositionStyle(pos);
            const isSelected = selected.includes(pos);
            return (
              <button
                key={pos}
                onClick={() => toggle(pos)}
                className={`w-full text-left px-3 py-1.5 text-xs flex items-center gap-2 hover:bg-muted transition-colors ${isSelected ? "bg-muted/50" : ""}`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} />
                <span className={`flex-1 px-1.5 py-0.5 rounded-full ${className}`}>{pos}</span>
                {isSelected && <Check className="w-3 h-3 text-primary shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

type RangeState = [number, number];

function RangeSliderFilter({
  label,
  bounds,
  value,
  onChange,
  unit,
}: {
  label: string;
  bounds: [number, number];
  value: RangeState;
  onChange: (v: RangeState) => void;
  unit?: string;
}) {
  const [bMin, bMax] = bounds;
  const isActive = value[0] > bMin || value[1] < bMax;
  const noData = bMin === bMax && bMin === 0;
  return (
    <div className="flex flex-col gap-1.5 min-w-36">
      <div className="flex items-center justify-between">
        <span className={`text-[10px] font-semibold uppercase tracking-wide ${isActive ? "text-primary" : "text-muted-foreground"}`}>{label}</span>
        {isActive && (
          <button onClick={() => onChange([bMin, bMax])} className="text-[9px] text-muted-foreground hover:text-foreground flex items-center gap-0.5">
            <X className="w-2.5 h-2.5" />
          </button>
        )}
      </div>
      {noData ? (
        <span className="text-[10px] text-muted-foreground/50 italic">sem dados</span>
      ) : (
        <>
          <Slider
            min={bMin}
            max={bMax}
            step={1}
            value={value}
            onValueChange={(v) => onChange(v as RangeState)}
            className="w-full"
          />
          <div className="flex justify-between text-[10px] text-muted-foreground">
            <span>{value[0]}{unit ?? ""}</span>
            <span>{value[1]}{unit ?? ""}</span>
          </div>
        </>
      )}
    </div>
  );
}

export default function Players() {
  const search = useSearch();
  const urlParams = new URLSearchParams(search);
  const [nameSearch, setNameSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState<"all" | "manual" | "wyscout">("all");
  const [activeKpiGroup, setActiveKpiGroup] = useState<string | null>(null);
  const [kpiFilters, setKpiFilters] = useState<KpiFilters>({});
  const [showFilters, setShowFilters] = useState(false);
  const [positionsFilter, setPositionsFilter] = useState<string[]>([]);

  const contractExpiring = urlParams.get("contractExpiring") === "true";
  const queryParams: Record<string, unknown> = {};
  if (contractExpiring) queryParams.contractExpiring = true;

  const { data: players, isLoading } = useListPlayers(queryParams as Parameters<typeof useListPlayers>[0]);
  const deletePlayer = useDeletePlayer();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const activeGroup = KPI_GROUPS.find((g) => g.id === activeKpiGroup) ?? null;

  const monitoredPlayers = useMemo(() => {
    return (players ?? []).filter((p) => (p as { status?: string | null }).status != null);
  }, [players]);

  const ageBounds = useMemo<[number, number]>(() => {
    const vals = monitoredPlayers.map((p) => p.age).filter((v): v is number => v != null);
    if (!vals.length) return [0, 0];
    return [Math.min(...vals), Math.max(...vals)];
  }, [monitoredPlayers]);

  const minBounds = useMemo<[number, number]>(() => {
    const vals = monitoredPlayers.map((p) => (p as { minutesPlayed?: number | null }).minutesPlayed).filter((v): v is number => v != null);
    if (!vals.length) return [0, 0];
    return [Math.min(...vals), Math.max(...vals)];
  }, [monitoredPlayers]);

  const partBounds = useMemo<[number, number]>(() => {
    const vals = monitoredPlayers.map((p) => (p as { matchesPlayed?: number | null }).matchesPlayed).filter((v): v is number => v != null);
    if (!vals.length) return [0, 0];
    return [Math.min(...vals), Math.max(...vals)];
  }, [monitoredPlayers]);

  const [ageRange, setAgeRange] = useState<RangeState>(ageBounds);
  const [minRange, setMinRange] = useState<RangeState>(minBounds);
  const [partRange, setPartRange] = useState<RangeState>(partBounds);

  useEffect(() => { setAgeRange(ageBounds); }, [ageBounds[0], ageBounds[1]]);
  useEffect(() => { setMinRange(minBounds); }, [minBounds[0], minBounds[1]]);
  useEffect(() => { setPartRange(partBounds); }, [partBounds[0], partBounds[1]]);

  const allPositions = useMemo(() => {
    const set = new Set<string>();
    monitoredPlayers.forEach((p) => {
      const primary = primaryPosition(p.position);
      if (primary) set.add(primary);
    });
    return Array.from(set).sort();
  }, [monitoredPlayers]);

  const hasRangeFilter =
    ageRange[0] > ageBounds[0] || ageRange[1] < ageBounds[1] ||
    minRange[0] > minBounds[0] || minRange[1] < minBounds[1] ||
    partRange[0] > partBounds[0] || partRange[1] < partBounds[1];

  const filtered = useMemo(() => {
    let list = monitoredPlayers;

    if (sourceFilter !== "all") list = list.filter((p) => (p as { source?: string | null }).source === sourceFilter);
    if (nameSearch) list = list.filter((p) => p.name.toLowerCase().includes(nameSearch.toLowerCase()));
    if (positionsFilter.length > 0) list = list.filter((p) => { const pp = primaryPosition(p.position); return pp && positionsFilter.includes(pp); });

    if (ageBounds[0] !== ageBounds[1]) {
      list = list.filter((p) => { const v = p.age; if (v == null) return true; return v >= ageRange[0] && v <= ageRange[1]; });
    }
    if (minBounds[0] !== minBounds[1]) {
      list = list.filter((p) => { const v = (p as { minutesPlayed?: number | null }).minutesPlayed; if (v == null) return true; return v >= minRange[0] && v <= minRange[1]; });
    }
    if (partBounds[0] !== partBounds[1]) {
      list = list.filter((p) => { const v = (p as { matchesPlayed?: number | null }).matchesPlayed; if (v == null) return true; return v >= partRange[0] && v <= partRange[1]; });
    }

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
  }, [monitoredPlayers, nameSearch, positionsFilter, ageRange, minRange, partRange, ageBounds, minBounds, partBounds, activeGroup, kpiFilters]);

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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Base de Jogadores</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {contractExpiring ? "Jogadores com contratos vencendo" : "Atletas monitorados e em processo de contratação"}
          </p>
        </div>
        <Link href="/players/new">
          <Button data-testid="button-new-player">
            <Plus className="w-4 h-4 mr-2" />
            Novo Jogador
          </Button>
        </Link>
      </div>

      {/* Search + filters row */}
      <div className="flex gap-3 flex-wrap items-center">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-muted-foreground" />
          <Input data-testid="input-search-player" className="pl-8 w-52" placeholder="Buscar jogador..." value={nameSearch} onChange={(e) => setNameSearch(e.target.value)} />
        </div>
        {allPositions.length > 0 && (
          <PositionFilterDropdown positions={allPositions} selected={positionsFilter} onChange={setPositionsFilter} />
        )}
        {/* Source filter */}
        <div className="flex items-center rounded-md border border-input bg-background overflow-hidden text-xs">
          {(["all", "wyscout", "manual"] as const).map((val) => {
            const label = val === "all" ? "Todos" : val === "wyscout" ? "Dados" : "Visualização";
            const active = sourceFilter === val;
            return (
              <button
                key={val}
                onClick={() => setSourceFilter(val)}
                className={`px-3 py-1.5 transition-colors border-r border-input last:border-r-0 ${active ? "bg-primary text-primary-foreground font-medium" : "text-muted-foreground hover:bg-muted"}`}
              >
                {val === "manual" && <Eye className="w-3 h-3 inline mr-1 text-amber-500" />}
                {label}
              </button>
            );
          })}
        </div>
        <Badge variant="secondary" className="self-center">{filtered.length} jogadores</Badge>
      </div>

      {/* Range sliders */}
      {monitoredPlayers.length > 0 && (
        <div className="flex gap-6 flex-wrap items-end py-3 border-y border-border/50">
          <RangeSliderFilter label="Idade" bounds={ageBounds} value={ageRange} onChange={setAgeRange} />
          <RangeSliderFilter label="Min." bounds={minBounds} value={minRange} onChange={setMinRange} />
          <RangeSliderFilter label="Part." bounds={partBounds} value={partRange} onChange={setPartRange} />
          {hasRangeFilter && (
            <button
              onClick={() => { setAgeRange(ageBounds); setMinRange(minBounds); setPartRange(partBounds); }}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground self-end pb-1"
            >
              <X className="w-3 h-3" /> Limpar
            </button>
          )}
        </div>
      )}

      {/* KPI group tabs */}
      <div className="flex gap-1 flex-wrap border-b border-border pb-0">
        <button
          onClick={() => { setActiveKpiGroup(null); clearKpiFilters(); }}
          className={`px-3 py-1.5 text-xs font-medium rounded-t-md border-b-2 transition-colors ${
            activeKpiGroup === null ? "border-primary text-primary bg-primary/5" : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Geral
        </button>
        {KPI_GROUPS.map((g) => (
          <button
            key={g.id}
            onClick={() => { setActiveKpiGroup(g.id); setShowFilters(false); clearKpiFilters(); }}
            className={`px-3 py-1.5 text-xs font-medium rounded-t-md border-b-2 transition-colors ${
              activeKpiGroup === g.id ? "border-primary text-primary bg-primary/5" : "border-transparent text-muted-foreground hover:text-foreground"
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
                  <Input type="number" placeholder="Mín" className="h-7 text-xs" value={kpiFilters[field.key]?.min ?? ""} onChange={(e) => setKpiFilter(field.key, "min", e.target.value)} />
                  <Input type="number" placeholder="Máx" className="h-7 text-xs" value={kpiFilters[field.key]?.max ?? ""} onChange={(e) => setKpiFilter(field.key, "max", e.target.value)} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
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
                <th className="text-center px-3 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap hidden md:table-cell">Pé</th>
                <th className="text-center px-3 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap hidden md:table-cell">Min.</th>
                <th className="text-center px-3 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap hidden md:table-cell">Part.</th>
                {activeGroup?.fields.map((f) => (
                  <th key={f.key} className="text-right px-3 py-2.5 text-xs font-semibold text-primary whitespace-nowrap">{f.label}</th>
                ))}
                <th className="text-right px-3 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p, i) => (
                <tr key={p.id} data-testid={`row-player-${p.id}`} className={`border-b border-border last:border-0 transition-colors hover:bg-muted/20 ${i % 2 === 0 ? "" : "bg-muted/10"}`}>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <PlayerAvatar
                        name={p.name}
                        photoUrl={(p as { photoUrl?: string | null }).photoUrl}
                      />
                      <div className="min-w-0">
                        <Link href={`/players/${p.id}`}>
                          <span className="font-medium text-foreground hover:text-primary cursor-pointer whitespace-nowrap">{p.name}</span>
                        </Link>
                        <div className="flex items-center gap-1.5">
                          {p.nationality && <p className="text-[10px] text-muted-foreground">{p.nationality}</p>}
                          {(p as { source?: string | null }).source === "manual" && (
                            <span title="Adicionado por visualização" className="inline-flex items-center gap-0.5 text-[9px] text-amber-600/80 font-medium">
                              <Eye className="w-2.5 h-2.5" />
                              viz.
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5"><PositionBadge position={p.position ?? null} /></td>
                  <td className="px-3 py-2.5 text-muted-foreground whitespace-nowrap hidden md:table-cell">{p.club ?? "—"}</td>
                  <td className="px-3 py-2.5 text-muted-foreground whitespace-nowrap hidden lg:table-cell">{(p as { leagueName?: string | null }).leagueName ?? "—"}</td>
                  <td className="px-3 py-2.5 text-center text-muted-foreground">{p.age ?? "—"}</td>
                  <td className="px-3 py-2.5 text-center text-muted-foreground hidden md:table-cell">{(p as { foot?: string | null }).foot ?? "—"}</td>
                  <td className="px-3 py-2.5 text-center text-muted-foreground hidden md:table-cell">{(p as { minutesPlayed?: number | null }).minutesPlayed ?? "—"}</td>
                  <td className="px-3 py-2.5 text-center text-muted-foreground hidden md:table-cell">{(p as { matchesPlayed?: number | null }).matchesPlayed ?? "—"}</td>
                  {activeGroup?.fields.map((f) => {
                    const val = getKpi(p as unknown as Record<string, unknown>, activeGroup.dbKey, f.key);
                    return (
                      <td key={f.key} className="px-3 py-2.5 text-right font-mono text-xs">
                        {val !== null ? <span className="text-foreground font-semibold">{val}{f.suffix ?? ""}</span> : <span className="text-muted-foreground/40">—</span>}
                      </td>
                    );
                  })}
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
