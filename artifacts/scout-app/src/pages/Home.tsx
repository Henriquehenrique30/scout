import { Link } from "wouter";
import { AlertTriangle, Users, Globe, TrendingUp, Clock, ArrowRight, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useGetDashboardSummary,
  useGetExpiringContracts,
  useGetRecentPlayers,
  useListLeagues,
  useListPlayers,
  useListPipeline,
} from "@workspace/api-client-react";

const STAGE_LABELS: Record<string, string> = {
  interest: "Interesse",
  contact: "Contato",
  negotiation: "Negociação",
  board_approval: "Aprovação",
  signed: "Assinado",
  rejected: "Rejeitado",
};

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  scouted: { label: "Monitorado", color: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300" },
  monitored: { label: "Para Contratar", color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300" },
  our_player: { label: "Nosso Jogador", color: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300" },
};

export default function Home() {
  const { data: summary, isLoading: summaryLoading } = useGetDashboardSummary();
  const { data: expiring, isLoading: expiringLoading } = useGetExpiringContracts();
  const { data: recent, isLoading: recentLoading } = useGetRecentPlayers();
  const { data: leagues, isLoading: leaguesLoading } = useListLeagues();
  const { data: monitored, isLoading: monitoredLoading } = useListPlayers({ status: "monitored" });
  const { data: pipeline, isLoading: pipelineLoading } = useListPipeline();

  const baseLeagues = leagues?.filter((l) => l.type === "base") ?? [];
  const wyscoutLeagues = leagues?.filter((l) => l.type === "wyscout") ?? [];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Visao geral do departamento de scouting</p>
        </div>

        {/* Expiring contracts alert */}
        {!expiringLoading && (expiring?.length ?? 0) > 0 && (
          <Link href="/players?contractExpiring=true">
            <div data-testid="alert-expiring-contracts" className="flex items-center gap-2 px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-lg cursor-pointer hover:bg-amber-100 transition-colors dark:bg-amber-900/20 dark:border-amber-800">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span className="text-sm font-medium text-amber-800 dark:text-amber-300">
                {expiring?.length} contrato{expiring?.length !== 1 ? "s" : ""} vencendo
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-amber-600" />
            </div>
          </Link>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          loading={summaryLoading}
          icon={Globe}
          title="Ligas Wyscout"
          value={summary?.totalWyscoutLeagues ?? 0}
          sub="monitoradas"
          color="text-blue-600"
          bg="bg-blue-50 dark:bg-blue-900/20"
        />
        <StatCard
          loading={summaryLoading}
          icon={Users}
          title="Total de Jogadores"
          value={summary?.totalPlayers ?? 0}
          sub="na base de dados"
          color="text-green-600"
          bg="bg-green-50 dark:bg-green-900/20"
        />
        <StatCard
          loading={summaryLoading}
          icon={TrendingUp}
          title="Para Contratar"
          value={summary?.monitoredPlayers ?? 0}
          sub="jogadores monitorados"
          color="text-purple-600"
          bg="bg-purple-50 dark:bg-purple-900/20"
        />
        <StatCard
          loading={summaryLoading}
          icon={Clock}
          title="Contratos Vencendo"
          value={summary?.expiringContractsCount ?? 0}
          sub="nos proximos 12 meses"
          color="text-amber-600"
          bg="bg-amber-50 dark:bg-amber-900/20"
        />
      </div>

      {/* Recent Players */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-foreground">Últimos Inseridos na Base</h2>
          <Link href="/players">
            <span className="text-xs text-primary hover:underline cursor-pointer">Ver todos</span>
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {recentLoading
            ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)
            : (recent?.length ?? 0) === 0
            ? (
              <div className="col-span-3 text-center py-8 text-muted-foreground text-sm border border-dashed rounded-xl">
                Nenhum jogador monitorado ainda.
              </div>
            )
            : recent?.map((p) => (
              <Link key={p.id} href={`/players/${p.id}`}>
                <Card data-testid={`card-recent-player-${p.id}`} className="cursor-pointer hover:shadow-md transition-shadow border-card-border">
                  <CardContent className="pt-4 pb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 text-primary font-bold text-sm">
                        {p.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-sm truncate text-foreground">{p.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{p.position ?? "—"} · {p.club ?? "—"}</p>
                        {p.age && <p className="text-[10px] text-muted-foreground/70 mt-0.5">{p.age} anos</p>}
                      </div>
                      <ArrowRight className="w-4 h-4 text-muted-foreground/40 shrink-0" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
        </div>
      </div>

      {/* Leagues + Monitored + Pipeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Leagues */}
        <div className="lg:col-span-1 space-y-4">
          <LeagueList title="Base de Ligas" leagues={baseLeagues} loading={leaguesLoading} href="/leagues?type=base" />
          <LeagueList title="Ligas Wyscout" leagues={wyscoutLeagues} loading={leaguesLoading} href="/leagues?type=wyscout" />
        </div>

        {/* Monitored players */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-foreground">Jogadores para Contratar</h2>
            <Link href="/players?status=monitored">
              <span className="text-xs text-primary hover:underline cursor-pointer">Ver todos</span>
            </Link>
          </div>
          <Card className="border-card-border">
            <CardContent className="p-0">
              {monitoredLoading
                ? <div className="p-4"><Skeleton className="h-40" /></div>
                : (monitored?.length ?? 0) === 0
                ? <p className="text-sm text-muted-foreground text-center py-8">Nenhum jogador monitorado</p>
                : monitored?.slice(0, 8).map((p, i) => (
                  <Link key={p.id} href={`/players/${p.id}`}>
                    <div
                      data-testid={`item-monitored-${p.id}`}
                      className={`flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-muted/50 transition-colors ${i !== 0 ? "border-t border-border" : ""}`}
                    >
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">
                        {p.name.charAt(0)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate text-foreground">{p.name}</p>
                        <p className="text-xs text-muted-foreground">{p.position ?? "—"}</p>
                      </div>
                      <Trophy className="w-3.5 h-3.5 text-muted-foreground" />
                    </div>
                  </Link>
                ))
              }
            </CardContent>
          </Card>
        </div>

        {/* Pipeline */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-foreground">Pipeline de Contratacao</h2>
            <Link href="/pipeline">
              <span className="text-xs text-primary hover:underline cursor-pointer">Ver tudo</span>
            </Link>
          </div>
          <Card className="border-card-border">
            <CardContent className="p-4 space-y-2">
              {pipelineLoading
                ? <Skeleton className="h-40" />
                : Object.entries(STAGE_LABELS).map(([key, label]) => {
                  const count = summary?.pipelineByStage?.[key] ?? pipeline?.filter((p) => p.stage === key).length ?? 0;
                  return (
                    <div key={key} className="flex items-center justify-between py-1.5 border-b border-border last:border-0">
                      <span className="text-sm text-foreground">{label}</span>
                      <Badge variant="secondary" className="text-xs">{count}</Badge>
                    </div>
                  );
                })
              }
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function StatCard({ loading, icon: Icon, title, value, sub, color, bg }: {
  loading: boolean;
  icon: React.ElementType;
  title: string;
  value: number;
  sub: string;
  color: string;
  bg: string;
}) {
  return (
    <Card className="border-card-border">
      <CardContent className="pt-4 pb-4">
        {loading ? (
          <Skeleton className="h-16" />
        ) : (
          <div className="flex items-start gap-3">
            <div className={`w-10 h-10 rounded-lg ${bg} flex items-center justify-center flex-shrink-0`}>
              <Icon className={`w-5 h-5 ${color}`} />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground leading-none">{value}</p>
              <p className="text-xs text-muted-foreground mt-1">{title}</p>
              <p className="text-[10px] text-muted-foreground/70">{sub}</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function LeagueList({ title, leagues, loading, href }: { title: string; leagues: Array<{ id: number; name: string; country: string; playerCount: number }>; loading: boolean; href: string }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        <Link href={href}>
          <span className="text-xs text-primary hover:underline cursor-pointer">Ver todas</span>
        </Link>
      </div>
      <Card className="border-card-border">
        <CardContent className="p-0">
          {loading
            ? <div className="p-3"><Skeleton className="h-24" /></div>
            : leagues.length === 0
            ? <p className="text-xs text-muted-foreground text-center py-4">Nenhuma liga cadastrada</p>
            : leagues.slice(0, 5).map((l, i) => (
              <Link key={l.id} href={`/leagues/${l.id}`}>
                <div className={`flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-muted/50 ${i !== 0 ? "border-t border-border" : ""}`}>
                  <div>
                    <p className="text-sm font-medium text-foreground">{l.name}</p>
                    <p className="text-[10px] text-muted-foreground">{l.country}</p>
                  </div>
                  <span className="text-[10px] text-muted-foreground">{l.playerCount} jog.</span>
                </div>
              </Link>
            ))
          }
        </CardContent>
      </Card>
    </div>
  );
}
