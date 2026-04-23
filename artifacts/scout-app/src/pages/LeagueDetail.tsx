import { Link, useLocation, useParams } from "wouter";
import { useRef, useState, useMemo, useEffect } from "react";
import { ArrowLeft, FileUp, Pencil, Upload, Globe, Users, X, SlidersHorizontal, Check, Filter, ChevronDown, UserPlus, Eye, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { useGetLeague, getGetLeagueQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { KPI_GROUPS, KpiFilters, getKpi, getPositionStyle, primaryPosition } from "@/lib/scout-config";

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
    function onOut(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }
    document.addEventListener("mousedown", onOut);
    return () => document.removeEventListener("mousedown", onOut);
  }, []);
  const toggle = (pos: string) => onChange(selected.includes(pos) ? selected.filter((p) => p !== pos) : [...selected, pos]);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`flex items-center gap-1.5 h-8 px-2.5 text-xs rounded-md border transition-colors
          ${selected.length > 0 ? "border-primary bg-primary/5 text-primary" : "border-input bg-background text-foreground hover:bg-muted"}`}
      >
        <Filter className="w-3 h-3" />
        Posição
        {selected.length > 0 && (
          <span className="bg-primary text-primary-foreground rounded-full w-3.5 h-3.5 flex items-center justify-center text-[9px] font-bold">{selected.length}</span>
        )}
        <ChevronDown className="w-3 h-3 opacity-60" />
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 z-50 bg-popover border border-border rounded-lg shadow-lg py-1 min-w-44 max-h-64 overflow-y-auto">
          {selected.length > 0 && (
            <button className="w-full text-left px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted flex items-center gap-1.5" onClick={() => onChange([])}>
              <X className="w-3 h-3" /> Limpar seleção
            </button>
          )}
          {positions.map((pos) => {
            const { className, dot } = getPositionStyle(pos);
            const isSel = selected.includes(pos);
            return (
              <button key={pos} onClick={() => toggle(pos)} className={`w-full text-left px-3 py-1.5 text-xs flex items-center gap-2 hover:bg-muted ${isSel ? "bg-muted/50" : ""}`}>
                <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} />
                <span className={`flex-1 px-1.5 py-0.5 rounded-full ${className}`}>{pos}</span>
                {isSel && <Check className="w-3 h-3 text-primary shrink-0" />}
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

export default function LeagueDetail() {
  const { id } = useParams();
  const numId = parseInt(id ?? "", 10);
  const [, setLocation] = useLocation();
  const { data: league, isLoading } = useGetLeague(numId, { query: { enabled: !!numId, queryKey: getGetLeagueQueryKey(numId) } });
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [xlsxFile, setXlsxFile] = useState<File | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [importing, setImporting] = useState(false);
  const [replaceExisting, setReplaceExisting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [nameSearch, setNameSearch] = useState("");
  const [positionsFilter, setPositionsFilter] = useState<string[]>([]);
  const [activeKpiGroup, setActiveKpiGroup] = useState<string | null>(null);
  const [kpiFilters, setKpiFilters] = useState<KpiFilters>({});
  const [showFilters, setShowFilters] = useState(false);
  const [addingId, setAddingId] = useState<number | null>(null);
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualForm, setManualForm] = useState({ name: "", position: "", club: "", age: "", foot: "" });
  const [savingManual, setSavingManual] = useState(false);

  const players = league?.players ?? [];

  const ageBounds = useMemo<[number, number]>(() => {
    const vals = players.map((p) => p.age).filter((v): v is number => v != null);
    if (!vals.length) return [0, 0];
    return [Math.min(...vals), Math.max(...vals)];
  }, [players]);

  const minBounds = useMemo<[number, number]>(() => {
    const vals = players.map((p) => (p as { minutesPlayed?: number | null }).minutesPlayed).filter((v): v is number => v != null);
    if (!vals.length) return [0, 0];
    return [Math.min(...vals), Math.max(...vals)];
  }, [players]);

  const partBounds = useMemo<[number, number]>(() => {
    const vals = players.map((p) => (p as { matchesPlayed?: number | null }).matchesPlayed).filter((v): v is number => v != null);
    if (!vals.length) return [0, 0];
    return [Math.min(...vals), Math.max(...vals)];
  }, [players]);

  const [ageRange, setAgeRange] = useState<RangeState>(ageBounds);
  const [minRange, setMinRange] = useState<RangeState>(minBounds);
  const [partRange, setPartRange] = useState<RangeState>(partBounds);

  useEffect(() => { setAgeRange(ageBounds); }, [ageBounds[0], ageBounds[1]]);
  useEffect(() => { setMinRange(minBounds); }, [minBounds[0], minBounds[1]]);
  useEffect(() => { setPartRange(partBounds); }, [partBounds[0], partBounds[1]]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setXlsxFile(file);
  };
  const clearFile = () => { setXlsxFile(null); if (fileInputRef.current) fileInputRef.current.value = ""; };
  const handleImport = async () => {
    if (!xlsxFile) return;
    setImporting(true);
    try {
      const fd = new FormData();
      fd.append("file", xlsxFile);
      const url = `/api/leagues/${numId}/import-xlsx${replaceExisting ? "?replace=true" : ""}`;
      const res = await fetch(url, { method: "POST", body: fd });
      const result = await res.json();
      const headerInfo = result.detectedHeaders ? ` | Colunas: ${result.detectedHeaders.slice(0, 6).join(", ")}...` : "";
      toast({ title: `${result.imported ?? 0} jogadores importados${result.skipped ? `, ${result.skipped} ignorados` : ""}`, description: headerInfo || undefined });
      clearFile();
      setShowImport(false);
      queryClient.invalidateQueries({ queryKey: getGetLeagueQueryKey(numId) });
    } catch {
      toast({ title: "Erro na importação", variant: "destructive" });
    } finally {
      setImporting(false);
    }
  };

  const handleAddToMonitored = async (playerId: number, playerName: string) => {
    setAddingId(playerId);
    try {
      const res = await fetch(`/api/players/${playerId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "scouted", source: "wyscout" }),
      });
      if (!res.ok) throw new Error("Falha");
      toast({ title: `${playerName} adicionado aos monitorados` });
      queryClient.invalidateQueries({ queryKey: getGetLeagueQueryKey(numId) });
    } catch {
      toast({ title: "Erro ao adicionar jogador", variant: "destructive" });
    } finally {
      setAddingId(null);
    }
  };

  const handleAddManual = async () => {
    if (!manualForm.name.trim()) { toast({ title: "Nome é obrigatório", variant: "destructive" }); return; }
    setSavingManual(true);
    try {
      const res = await fetch("/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: manualForm.name.trim(),
          position: manualForm.position || null,
          club: manualForm.club || null,
          age: manualForm.age ? parseInt(manualForm.age, 10) : null,
          foot: manualForm.foot || null,
          leagueId: numId,
          status: "scouted",
          source: "manual",
        }),
      });
      if (!res.ok) throw new Error("Falha");
      toast({ title: `${manualForm.name} adicionado à base` });
      setManualForm({ name: "", position: "", club: "", age: "", foot: "" });
      setShowManualForm(false);
      queryClient.invalidateQueries({ queryKey: getGetLeagueQueryKey(numId) });
    } catch {
      toast({ title: "Erro ao adicionar jogador", variant: "destructive" });
    } finally {
      setSavingManual(false);
    }
  };

  const activeGroup = KPI_GROUPS.find((g) => g.id === activeKpiGroup) ?? null;

  const allPositions = useMemo(() => {
    const set = new Set<string>();
    players.forEach((p) => { const pp = primaryPosition(p.position); if (pp) set.add(pp); });
    return Array.from(set).sort();
  }, [players]);

  const setKpiFilter = (fieldKey: string, side: "min" | "max", value: string) => {
    setKpiFilters((prev) => ({ ...prev, [fieldKey]: { ...prev[fieldKey] ?? { min: "", max: "" }, [side]: value } }));
  };
  const clearKpiFilters = () => setKpiFilters({});
  const activeFilterCount = Object.values(kpiFilters).filter((f) => f.min !== "" || f.max !== "").length;

  const hasRangeFilter =
    ageRange[0] > ageBounds[0] || ageRange[1] < ageBounds[1] ||
    minRange[0] > minBounds[0] || minRange[1] < minBounds[1] ||
    partRange[0] > partBounds[0] || partRange[1] < partBounds[1];

  const filteredPlayers = useMemo(() => {
    let list = players;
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
  }, [players, nameSearch, positionsFilter, ageRange, minRange, partRange, ageBounds, minBounds, partBounds, activeGroup, kpiFilters]);

  if (isLoading) return <div className="p-6"><Skeleton className="h-96" /></div>;
  if (!league) return <div className="p-6 text-muted-foreground">Liga não encontrada</div>;

  return (
    <div className="p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/leagues")}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            {league.logoUrl ? (
              <img src={league.logoUrl} alt={league.name} className="w-10 h-10 rounded object-contain bg-muted" />
            ) : (
              <div className="w-10 h-10 rounded bg-muted flex items-center justify-center">
                <Globe className="w-5 h-5 text-muted-foreground" />
              </div>
            )}
            <div>
              <h1 className="text-2xl font-bold text-foreground">{league.name}</h1>
              <p className="text-sm text-muted-foreground">{league.country}{league.season ? ` · ${league.season}` : ""}</p>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowImport(!showImport)}>
            <Upload className="w-4 h-4 mr-2" />
            Importar .xlsx
          </Button>
          <Link href={`/leagues/${numId}/edit`}>
            <Button size="sm">
              <Pencil className="w-4 h-4 mr-2" />
              Editar
            </Button>
          </Link>
        </div>
      </div>

      {/* Info badges */}
      <div className="flex gap-4">
        <Badge variant="outline">{league.type === "wyscout" ? "Wyscout" : "Base"}</Badge>
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <Users className="w-4 h-4" />
          {league.playerCount} jogadores
        </div>
      </div>

      {/* XLSX Import */}
      {showImport && (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Importar Jogadores via Excel (.xlsx)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <input ref={fileInputRef} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="hidden" onChange={handleFileChange} />
            {xlsxFile ? (
              <div className="flex items-center gap-2 rounded-md border border-primary/40 bg-background px-3 py-2.5">
                <FileUp className="w-4 h-4 text-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-primary font-medium truncate">{xlsxFile.name}</p>
                  <p className="text-xs text-muted-foreground">{(xlsxFile.size / 1024).toFixed(1)} KB</p>
                </div>
                <button type="button" onClick={clearFile} className="text-muted-foreground hover:text-foreground shrink-0"><X className="w-4 h-4" /></button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex flex-col items-center justify-center gap-1.5 rounded-md border-2 border-dashed border-primary/30 hover:border-primary/60 hover:bg-primary/5 transition-colors py-5 text-muted-foreground"
              >
                <FileUp className="w-5 h-5" />
                <span className="text-sm font-medium">Clique para selecionar o arquivo .xlsx</span>
                <span className="text-xs">Arquivo exportado do Wyscout com os KPIs dos jogadores</span>
              </button>
            )}
            <label className="flex items-center gap-2 cursor-pointer text-xs text-muted-foreground select-none">
              <input
                type="checkbox"
                className="rounded"
                checked={replaceExisting}
                onChange={(e) => setReplaceExisting(e.target.checked)}
              />
              Apagar jogadores existentes e reimportar (atualiza Clube, Pé, Min., Part.)
            </label>
            <div className="flex gap-2">
              <Button size="sm" onClick={handleImport} disabled={importing || !xlsxFile}>{importing ? "Importando..." : (replaceExisting ? "Reimportar" : "Importar")}</Button>
              <Button size="sm" variant="outline" onClick={() => { setShowImport(false); clearFile(); setReplaceExisting(false); }}>Cancelar</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Players section */}
      <Card className="border-card-border">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-4 h-4" />
              Jogadores da Liga
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant="secondary">{filteredPlayers.length} / {league.playerCount}</Badge>
              {league.type === "base" && (
                <Button size="sm" variant={showManualForm ? "secondary" : "outline"} className="h-7 px-2.5 text-xs gap-1" onClick={() => setShowManualForm(!showManualForm)}>
                  <Plus className="w-3 h-3" />
                  Adicionar Jogador
                </Button>
              )}
            </div>
          </div>

          {/* Manual add form for base leagues */}
          {league.type === "base" && showManualForm && (
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 mt-1 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-primary flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5" />
                  Inserção por Visualização
                </p>
                <button onClick={() => setShowManualForm(false)} className="text-muted-foreground hover:text-foreground"><X className="w-3.5 h-3.5" /></button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                <div className="col-span-2 md:col-span-1">
                  <label className="text-[10px] text-muted-foreground font-medium block mb-1">Nome *</label>
                  <Input
                    className="h-8 text-xs"
                    placeholder="Nome do jogador"
                    value={manualForm.name}
                    onChange={(e) => setManualForm((f) => ({ ...f, name: e.target.value }))}
                    onKeyDown={(e) => e.key === "Enter" && handleAddManual()}
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground font-medium block mb-1">Posição</label>
                  <Input className="h-8 text-xs" placeholder="Ex: AMF" value={manualForm.position} onChange={(e) => setManualForm((f) => ({ ...f, position: e.target.value }))} />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground font-medium block mb-1">Clube</label>
                  <Input className="h-8 text-xs" placeholder="Ex: Flamengo" value={manualForm.club} onChange={(e) => setManualForm((f) => ({ ...f, club: e.target.value }))} />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground font-medium block mb-1">Idade</label>
                  <Input className="h-8 text-xs" type="number" placeholder="Ex: 23" value={manualForm.age} onChange={(e) => setManualForm((f) => ({ ...f, age: e.target.value }))} />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground font-medium block mb-1">Pé</label>
                  <Input className="h-8 text-xs" placeholder="direito / esquerdo" value={manualForm.foot} onChange={(e) => setManualForm((f) => ({ ...f, foot: e.target.value }))} />
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" className="h-7 text-xs" onClick={handleAddManual} disabled={savingManual || !manualForm.name.trim()}>
                  {savingManual ? "Salvando..." : "Adicionar"}
                </Button>
                <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => { setShowManualForm(false); setManualForm({ name: "", position: "", club: "", age: "", foot: "" }); }}>
                  Cancelar
                </Button>
              </div>
            </div>
          )}

          {/* Search + position filter row */}
          {players.length > 0 && (
            <div className="flex gap-2 flex-wrap items-center pt-2">
              <div className="relative">
                <Input
                  className="h-8 pl-7 w-44 text-xs"
                  placeholder="Buscar jogador..."
                  value={nameSearch}
                  onChange={(e) => setNameSearch(e.target.value)}
                />
                <svg className="absolute left-2 top-2 w-3.5 h-3.5 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>
              </div>
              {allPositions.length > 0 && (
                <PositionFilterDropdown positions={allPositions} selected={positionsFilter} onChange={setPositionsFilter} />
              )}
            </div>
          )}

          {/* Range sliders row */}
          {players.length > 0 && (
            <div className="flex gap-6 flex-wrap items-end pt-3 pb-1 border-b border-border/50">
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

          {/* KPI tabs */}
          {players.length > 0 && (
            <div className="flex gap-1 flex-wrap border-b border-border pt-1">
              <button
                onClick={() => { setActiveKpiGroup(null); clearKpiFilters(); }}
                className={`px-3 py-1.5 text-xs font-medium rounded-t-md border-b-2 transition-colors ${activeKpiGroup === null ? "border-primary text-primary bg-primary/5" : "border-transparent text-muted-foreground hover:text-foreground"}`}
              >
                Geral
              </button>
              {KPI_GROUPS.map((g) => (
                <button
                  key={g.id}
                  onClick={() => { setActiveKpiGroup(g.id); setShowFilters(false); clearKpiFilters(); }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-t-md border-b-2 transition-colors ${activeKpiGroup === g.id ? "border-primary text-primary bg-primary/5" : "border-transparent text-muted-foreground hover:text-foreground"}`}
                >
                  {g.label}
                </button>
              ))}
              {activeGroup && (
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className={`ml-auto flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-t-md transition-colors ${activeFilterCount > 0 ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Filtros {activeFilterCount > 0 && <span className="bg-primary text-primary-foreground rounded-full w-4 h-4 flex items-center justify-center text-[10px]">{activeFilterCount}</span>}
                </button>
              )}
            </div>
          )}

          {/* KPI filter panel */}
          {activeGroup && showFilters && (
            <div className="rounded-lg border border-border bg-muted/30 p-3 mt-1">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Filtros — {activeGroup.label}</p>
                {activeFilterCount > 0 && (
                  <button onClick={clearKpiFilters} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                    <X className="w-3 h-3" /> Limpar
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
                {activeGroup.fields.map((field) => (
                  <div key={field.key} className="space-y-1">
                    <p className="text-[10px] font-medium text-foreground">{field.label}{field.suffix ? ` (${field.suffix})` : ""}</p>
                    <div className="flex gap-1">
                      <Input type="number" placeholder="Mín" className="h-6 text-xs px-1.5" value={kpiFilters[field.key]?.min ?? ""} onChange={(e) => setKpiFilter(field.key, "min", e.target.value)} />
                      <Input type="number" placeholder="Máx" className="h-6 text-xs px-1.5" value={kpiFilters[field.key]?.max ?? ""} onChange={(e) => setKpiFilter(field.key, "max", e.target.value)} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardHeader>

        <CardContent className="p-0">
          {players.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Users className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Nenhum jogador nesta liga.</p>
              <p className="text-xs mt-1">Importe dados via .xlsx ou cadastre um jogador manualmente.</p>
            </div>
          ) : filteredPlayers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">Nenhum jogador corresponde aos filtros.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap">Nome</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap">Posição</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap">Clube</th>
                    <th className="text-center px-4 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap">Idade</th>
                    <th className="text-center px-4 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap">Pé</th>
                    <th className="text-center px-4 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap">Min.</th>
                    <th className="text-center px-4 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap">Part.</th>
                    {activeGroup?.fields.map((f) => (
                      <th key={f.key} className="text-right px-3 py-2.5 text-xs font-semibold text-primary whitespace-nowrap">{f.label}</th>
                    ))}
                    <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPlayers.map((p, i) => {
                    const pAny = p as Record<string, unknown>;
                    const status = pAny.status as string | null;
                    const alreadyMonitored = status != null;
                    return (
                      <tr key={p.id} className={`border-b border-border last:border-0 hover:bg-muted/30 transition-colors ${i % 2 === 0 ? "" : "bg-muted/10"}`}>
                        <td className="px-4 py-2.5">
                          <Link href={`/players/${p.id}`}>
                            <span className="font-medium text-primary hover:underline cursor-pointer">{p.name}</span>
                          </Link>
                          {p.nationality && <p className="text-[10px] text-muted-foreground">{p.nationality}</p>}
                        </td>
                        <td className="px-4 py-2.5"><PositionBadge position={p.position ?? null} /></td>
                        <td className="px-4 py-2.5 text-muted-foreground whitespace-nowrap">{p.club ?? "—"}</td>
                        <td className="px-4 py-2.5 text-center text-muted-foreground">{p.age ?? "—"}</td>
                        <td className="px-4 py-2.5 text-center text-muted-foreground">{(pAny.foot as string | null) ?? "—"}</td>
                        <td className="px-4 py-2.5 text-center text-muted-foreground">{(pAny.minutesPlayed as number | null) ?? "—"}</td>
                        <td className="px-4 py-2.5 text-center text-muted-foreground">{(pAny.matchesPlayed as number | null) ?? "—"}</td>
                        {activeGroup?.fields.map((f) => {
                          const val = getKpi(pAny, activeGroup.dbKey, f.key);
                          return (
                            <td key={f.key} className="px-3 py-2.5 text-right font-mono text-xs">
                              {val !== null ? <span className="text-foreground font-semibold">{val}{f.suffix ?? ""}</span> : <span className="text-muted-foreground/40">—</span>}
                            </td>
                          );
                        })}
                        <td className="px-4 py-2.5 text-right">
                          {alreadyMonitored ? (
                            <span className="text-[10px] text-muted-foreground italic">Na base</span>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-xs gap-1 text-primary border-primary/40 hover:bg-primary/10"
                              disabled={addingId === p.id}
                              onClick={() => handleAddToMonitored(p.id, p.name)}
                            >
                              <UserPlus className="w-3 h-3" />
                              {addingId === p.id ? "..." : "Monitorar"}
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
