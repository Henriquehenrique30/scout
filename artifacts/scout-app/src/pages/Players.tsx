import { Link, useSearch } from "wouter";
import { useState } from "react";
import { Plus, Search, Filter, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useListPlayers, useDeletePlayer, getListPlayersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  scouted: { label: "Monitorado", className: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300" },
  monitored: { label: "Para Contratar", className: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300" },
  our_player: { label: "Nosso Jogador", className: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300" },
};

const KPI_GROUPS = ["kpiAttack", "kpiCreation", "kpi1x1", "kpiDefense", "kpiGoalkeeper", "kpiDiscipline"];
const KPI_LABELS: Record<string, string> = {
  kpiAttack: "Ataque",
  kpiCreation: "Criacao",
  kpi1x1: "1x1",
  kpiDefense: "Defesa",
  kpiGoalkeeper: "Goleiro",
  kpiDiscipline: "Disciplina",
};

export default function Players() {
  const search = useSearch();
  const urlParams = new URLSearchParams(search);
  const [statusFilter, setStatusFilter] = useState<string>(urlParams.get("status") ?? "all");
  const [nameSearch, setNameSearch] = useState("");
  const [expandedPlayer, setExpandedPlayer] = useState<number | null>(null);

  const contractExpiring = urlParams.get("contractExpiring") === "true";
  const queryParams: Record<string, unknown> = {};
  if (statusFilter !== "all") queryParams.status = statusFilter;
  if (contractExpiring) queryParams.contractExpiring = true;

  const { data: players, isLoading } = useListPlayers(queryParams as Parameters<typeof useListPlayers>[0]);
  const deletePlayer = useDeletePlayer();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const filtered = players?.filter((p) =>
    nameSearch ? p.name.toLowerCase().includes(nameSearch.toLowerCase()) : true
  ) ?? [];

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

  return (
    <div className="p-6 space-y-5">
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

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-muted-foreground" />
          <Input
            data-testid="input-search-player"
            className="pl-8 w-56"
            placeholder="Buscar jogador..."
            value={nameSearch}
            onChange={(e) => setNameSearch(e.target.value)}
          />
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

      {/* Table */}
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground border border-dashed rounded-xl">
          <p className="text-sm">Nenhum jogador encontrado.</p>
          <Link href="/players/new"><Button variant="link" className="mt-1 text-sm">Cadastrar jogador</Button></Link>
        </div>
      ) : (
        <div className="rounded-xl border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50 border-b border-border">
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Nome</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground hidden md:table-cell">Posicao</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground hidden lg:table-cell">Clube</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground hidden lg:table-cell">Liga</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground hidden md:table-cell">Contrato ate</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">KPIs</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground">Acoes</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p, i) => {
                const isExpanded = expandedPlayer === p.id;
                const hasKpis = KPI_GROUPS.some((k) => p[k as keyof typeof p] && Object.keys(p[k as keyof typeof p] as object).length > 0);
                return (
                  <>
                    <tr
                      key={p.id}
                      data-testid={`row-player-${p.id}`}
                      className={`border-b border-border last:border-0 transition-colors ${i % 2 === 0 ? "" : "bg-muted/10"} hover:bg-muted/20`}
                    >
                      <td className="px-4 py-3">
                        <Link href={`/players/${p.id}`}>
                          <span className="font-medium text-foreground hover:text-primary cursor-pointer">{p.name}</span>
                        </Link>
                        {p.nationality && <p className="text-[10px] text-muted-foreground">{p.nationality}</p>}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">{p.position ?? "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground hidden lg:table-cell">{p.club ?? "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground hidden lg:table-cell">{(p as { leagueName?: string | null }).leagueName ?? "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">
                        {p.contractUntil ? (
                          <span className={new Date(p.contractUntil) <= new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) ? "text-amber-600 font-medium" : ""}>
                            {new Date(p.contractUntil).toLocaleDateString("pt-BR")}
                          </span>
                        ) : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${STATUS_LABELS[p.status]?.className}`}>
                          {STATUS_LABELS[p.status]?.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {hasKpis && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 px-2 text-xs"
                            onClick={() => setExpandedPlayer(isExpanded ? null : p.id)}
                          >
                            KPIs {isExpanded ? <ChevronUp className="w-3 h-3 ml-1" /> : <ChevronDown className="w-3 h-3 ml-1" />}
                          </Button>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex gap-1 justify-end">
                          <Link href={`/players/${p.id}/edit`}>
                            <Button data-testid={`button-edit-player-${p.id}`} variant="ghost" size="sm" className="h-7 px-2 text-xs">Editar</Button>
                          </Link>
                          <Button
                            data-testid={`button-delete-player-${p.id}`}
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                            onClick={() => handleDelete(p.id, p.name)}
                          >
                            Remover
                          </Button>
                        </div>
                      </td>
                    </tr>
                    {isExpanded && hasKpis && (
                      <tr key={`${p.id}-kpis`} className="bg-muted/20">
                        <td colSpan={8} className="px-4 py-3">
                          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                            {KPI_GROUPS.map((kpiKey) => {
                              const kpiData = p[kpiKey as keyof typeof p] as Record<string, number> | null;
                              if (!kpiData || Object.keys(kpiData).length === 0) return null;
                              return (
                                <div key={kpiKey} className="bg-card border border-card-border rounded-lg p-2">
                                  <p className="text-[10px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">{KPI_LABELS[kpiKey]}</p>
                                  {Object.entries(kpiData).map(([k, v]) => (
                                    <div key={k} className="flex justify-between items-center">
                                      <span className="text-[10px] text-muted-foreground truncate">{k}</span>
                                      <span className="text-[10px] font-semibold text-foreground ml-1">{v}</span>
                                    </div>
                                  ))}
                                </div>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
