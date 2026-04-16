import { Link, useLocation, useParams } from "wouter";
import { ArrowLeft, Pencil, Users, Trophy, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetPlayer, getGetPlayerQueryKey } from "@workspace/api-client-react";

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  scouted: { label: "Monitorado", className: "bg-blue-100 text-blue-800" },
  monitored: { label: "Para Contratar", className: "bg-green-100 text-green-800" },
  our_player: { label: "Nosso Jogador", className: "bg-purple-100 text-purple-800" },
};

const KPI_GROUPS = [
  { key: "kpiAttack", label: "Ataque" },
  { key: "kpiCreation", label: "Criacao" },
  { key: "kpi1x1", label: "1x1" },
  { key: "kpiDefense", label: "Defesa" },
  { key: "kpiGoalkeeper", label: "Goleiro" },
  { key: "kpiDiscipline", label: "Disciplina" },
];

export default function PlayerDetail() {
  const { id } = useParams();
  const numId = parseInt(id ?? "", 10);
  const [, setLocation] = useLocation();
  const { data: player, isLoading } = useGetPlayer(numId, { query: { enabled: !!numId, queryKey: getGetPlayerQueryKey(numId) } });

  if (isLoading) return <div className="p-6"><Skeleton className="h-96" /></div>;
  if (!player) return <div className="p-6 text-muted-foreground">Jogador nao encontrado</div>;

  const hasKpis = KPI_GROUPS.some((g) => {
    const k = player[g.key as keyof typeof player];
    return k && typeof k === "object" && Object.keys(k).length > 0;
  });

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/players")}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            {player.photoUrl ? (
              <img src={player.photoUrl} alt={player.name} className="w-12 h-12 rounded-full object-cover flex-shrink-0" />
            ) : (
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg flex-shrink-0">
                {player.name.charAt(0)}
              </div>
            )}
            <div>
              <h1 className="text-2xl font-bold text-foreground">{player.name}</h1>
              <p className="text-sm text-muted-foreground">{player.position ?? "—"} · {player.nationality ?? "—"}</p>
            </div>
          </div>
        </div>
        <div>
          <span className={`text-xs px-3 py-1 rounded-full font-medium ${STATUS_LABELS[player.status]?.className}`}>
            {STATUS_LABELS[player.status]?.label}
          </span>
        </div>
        <Link href={`/players/${numId}/edit`}>
          <Button size="sm">
            <Pencil className="w-4 h-4 mr-2" />
            Editar
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Info */}
        <Card className="md:col-span-1 border-card-border">
          <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Users className="w-4 h-4" />Informacoes</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <InfoRow label="Clube" value={player.club} />
            <InfoRow label="Liga" value={(player as { leagueName?: string | null }).leagueName} />
            <InfoRow label="Idade" value={player.age ? `${player.age} anos` : undefined} />
            <InfoRow label="Contrato ate" value={player.contractUntil ? new Date(player.contractUntil).toLocaleDateString("pt-BR") : undefined} />
            <InfoRow label="Valor de Mercado" value={player.marketValue ? `R$ ${player.marketValue.toLocaleString("pt-BR")}` : undefined} />
          </CardContent>
        </Card>

        {/* Notes */}
        <Card className="md:col-span-2 border-card-border">
          <CardHeader><CardTitle className="text-sm flex items-center gap-2"><FileText className="w-4 h-4" />Observacoes</CardTitle></CardHeader>
          <CardContent>
            {player.notes ? (
              <p className="text-sm text-foreground whitespace-pre-wrap">{player.notes}</p>
            ) : (
              <p className="text-sm text-muted-foreground italic">Nenhuma observacao registrada.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* KPIs */}
      {hasKpis && (
        <Card className="border-card-border">
          <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Trophy className="w-4 h-4" />KPIs</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {KPI_GROUPS.map(({ key, label }) => {
                const kpiData = player[key as keyof typeof player] as Record<string, number> | null;
                if (!kpiData || Object.keys(kpiData).length === 0) return null;
                return (
                  <div key={key} className="bg-muted/30 rounded-lg p-3">
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-2">{label}</p>
                    {Object.entries(kpiData).map(([k, v]) => (
                      <div key={k} className="flex justify-between items-baseline mb-1 last:mb-0">
                        <span className="text-xs text-muted-foreground truncate flex-1">{k}</span>
                        <span className="text-sm font-bold text-foreground ml-2">{v}</span>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="flex justify-between items-baseline border-b border-border pb-2 last:border-0 last:pb-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-foreground">{value ?? "—"}</span>
    </div>
  );
}
