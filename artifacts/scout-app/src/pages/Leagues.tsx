import { Link, useSearch } from "wouter";
import { Plus, Pencil, Globe, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useListLeagues, useDeleteLeague, getListLeaguesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function Leagues() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const typeFilter = params.get("type") as "base" | "wyscout" | null;

  const { data: leagues, isLoading } = useListLeagues(typeFilter ? { type: typeFilter } : undefined);
  const deleteLeague = useDeleteLeague();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const baseLeagues = leagues?.filter((l) => l.type === "base") ?? [];
  const wyscoutLeagues = leagues?.filter((l) => l.type === "wyscout") ?? [];

  const handleDelete = (id: number, name: string) => {
    if (!confirm(`Remover a liga "${name}"?`)) return;
    deleteLeague.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListLeaguesQueryKey() });
        toast({ title: "Liga removida com sucesso" });
      },
      onError: () => toast({ title: "Erro ao remover liga", variant: "destructive" }),
    });
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Ligas</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Gerencie as ligas monitoradas pelo departamento</p>
        </div>
        <Link href="/leagues/new">
          <Button data-testid="button-new-league">
            <Plus className="w-4 h-4 mr-2" />
            Nova Liga
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
      ) : (
        <>
          {(!typeFilter || typeFilter === "base") && (
            <section>
              <h2 className="text-base font-semibold mb-3 flex items-center gap-2">
                <Globe className="w-4 h-4 text-muted-foreground" />
                Base de Ligas
                <Badge variant="secondary">{baseLeagues.length}</Badge>
              </h2>
              {baseLeagues.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground border border-dashed rounded-xl">
                  <Globe className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">Nenhuma liga base cadastrada.</p>
                  <Link href="/leagues/new"><Button variant="link" className="mt-1 text-sm">Adicionar liga</Button></Link>
                </div>
              ) : (
                <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                  {baseLeagues.map((l) => <LeagueCard key={l.id} league={l} onDelete={handleDelete} />)}
                </div>
              )}
            </section>
          )}

          {(!typeFilter || typeFilter === "wyscout") && (
            <section>
              <h2 className="text-base font-semibold mb-1 flex items-center gap-2">
                <Globe className="w-4 h-4 text-muted-foreground" />
                Ligas Wyscout
              </h2>
              <p className="text-xs text-muted-foreground mb-3">Ligas com dados importados via CSV do Wyscout</p>
              {wyscoutLeagues.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground border border-dashed rounded-xl">
                  <Globe className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">Nenhuma liga Wyscout cadastrada.</p>
                  <Link href="/leagues/new"><Button variant="link" className="mt-1 text-sm">Adicionar liga Wyscout</Button></Link>
                </div>
              ) : (
                <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                  {wyscoutLeagues.map((l) => <LeagueCard key={l.id} league={l} onDelete={handleDelete} />)}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}

function LeagueCard({ league, onDelete }: {
  league: { id: number; name: string; country: string; type: string; logoUrl?: string | null; playerCount: number; season?: string | null };
  onDelete: (id: number, name: string) => void;
}) {
  return (
    <Card data-testid={`card-league-${league.id}`} className="border-card-border hover:shadow-md transition-shadow">
      <CardContent className="pt-4 pb-4">
        <div className="flex items-start gap-3">
          {league.logoUrl ? (
            <img src={league.logoUrl} alt={league.name} className="w-10 h-10 rounded object-contain flex-shrink-0 bg-muted" />
          ) : (
            <div className="w-10 h-10 rounded bg-muted flex items-center justify-center flex-shrink-0">
              <Globe className="w-5 h-5 text-muted-foreground" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <Link href={`/leagues/${league.id}`}>
              <p className="font-semibold text-sm text-foreground hover:text-primary cursor-pointer truncate">{league.name}</p>
            </Link>
            <p className="text-xs text-muted-foreground">{league.country}{league.season ? ` · ${league.season}` : ""}</p>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="outline" className="text-[10px]">
                {league.type === "wyscout" ? "Wyscout" : "Base"}
              </Badge>
              <span className="text-[10px] text-muted-foreground">{league.playerCount} jogadores</span>
            </div>
          </div>
          <div className="flex gap-1 flex-shrink-0">
            <Link href={`/leagues/${league.id}/edit`}>
              <Button data-testid={`button-edit-league-${league.id}`} variant="ghost" size="icon" className="h-7 w-7">
                <Pencil className="w-3.5 h-3.5" />
              </Button>
            </Link>
            <Button
              data-testid={`button-delete-league-${league.id}`}
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-destructive hover:text-destructive"
              onClick={() => onDelete(league.id, league.name)}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
