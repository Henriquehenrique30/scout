import { useLocation, useParams } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect, useState } from "react";
import { ArrowLeft, ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetPlayer, useUpdatePlayer, useListLeagues, getListPlayersQueryKey, getGetPlayerQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const schema = z.object({
  name: z.string().min(1, "Nome obrigatorio"),
  nationality: z.string().optional(),
  position: z.string().optional(),
  age: z.string().optional(),
  leagueId: z.string().optional(),
  club: z.string().optional(),
  contractUntil: z.string().optional(),
  status: z.enum(["scouted", "monitored", "our_player"]),
  marketValue: z.string().optional(),
  minutesPlayed: z.string().optional(),
  matchesPlayed: z.string().optional(),
  photoUrl: z.string().optional(),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

interface KpiFieldDef { key: string; label: string; suffix?: string }
interface KpiGroupDef { key: string; label: string; fields: KpiFieldDef[] }

const KPI_GROUPS: KpiGroupDef[] = [
  {
    key: "kpiAttack", label: "Ataque",
    fields: [
      { key: "goals90", label: "Golos/90" },
      { key: "xg90", label: "xG/90" },
      { key: "shots90", label: "Remates/90" },
      { key: "shotsOnTargetPct", label: "Remates à baliza", suffix: "%" },
      { key: "touchesArea90", label: "Toques na área/90" },
    ],
  },
  {
    key: "kpiCreation", label: "Criação",
    fields: [
      { key: "assists90", label: "Assistências/90" },
      { key: "xA90", label: "xA/90" },
      { key: "keyPasses90", label: "Passes chave/90" },
      { key: "crosses90", label: "Cruzamentos/90" },
      { key: "crossesAccuratePct", label: "Cruzamentos certos", suffix: "%" },
      { key: "penAreaPasses90", label: "Passes para área/90" },
    ],
  },
  {
    key: "kpiPasses", label: "Passes",
    fields: [
      { key: "passes90", label: "Passes/90" },
      { key: "passesAccuratePct", label: "Passes certos", suffix: "%" },
      { key: "progressivePasses90", label: "Passes progressivos/90" },
      { key: "finalThirdPasses90", label: "Passes terço final/90" },
      { key: "smartPasses90", label: "Passes inteligentes/90" },
    ],
  },
  {
    key: "kpi1x1", label: "1x1",
    fields: [
      { key: "dribbles90", label: "Dribles/90" },
      { key: "dribblesSuccessPct", label: "Dribles com sucesso", suffix: "%" },
      { key: "offensiveDuels90", label: "Duelos ofensivos/90" },
      { key: "offensiveDuelsWonPct", label: "Duelos of. ganhos", suffix: "%" },
      { key: "progressiveRuns90", label: "Corridas progressivas/90" },
      { key: "accelerations90", label: "Acelerações/90" },
    ],
  },
  {
    key: "kpiDefense", label: "Defesa",
    fields: [
      { key: "defensiveActions90", label: "Ações defensivas/90" },
      { key: "interceptions90", label: "Interseções/90" },
      { key: "defensiveDuels90", label: "Duelos defensivos/90" },
      { key: "defensiveDuelsWonPct", label: "Duelos def. ganhos", suffix: "%" },
      { key: "aerialDuels90", label: "Duelos aéreos/90" },
      { key: "aerialDuelsWonPct", label: "Aéreos ganhos", suffix: "%" },
    ],
  },
  {
    key: "kpiDiscipline", label: "Disciplina",
    fields: [
      { key: "fouls90", label: "Faltas/90" },
      { key: "yellowCards90", label: "Cartões amarelos/90" },
      { key: "redCards90", label: "Cartões vermelhos/90" },
    ],
  },
];

type KpiValues = Record<string, Record<string, string>>;

export default function PlayerEdit() {
  const { id } = useParams();
  const numId = parseInt(id ?? "", 10);
  const [, setLocation] = useLocation();
  const { data: player, isLoading } = useGetPlayer(numId, { query: { enabled: !!numId, queryKey: getGetPlayerQueryKey(numId) } });
  const updatePlayer = useUpdatePlayer();
  const { data: leagues } = useListLeagues();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [kpiValues, setKpiValues] = useState<KpiValues>({});
  const [openKpis, setOpenKpis] = useState<Record<string, boolean>>({});

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "", nationality: "", position: "", age: "", leagueId: "", club: "",
      contractUntil: "", status: "scouted", marketValue: "", minutesPlayed: "",
      matchesPlayed: "", photoUrl: "", notes: "",
    },
  });

  useEffect(() => {
    if (player) {
      form.reset({
        name: player.name,
        nationality: player.nationality ?? "",
        position: player.position ?? "",
        age: player.age ? String(player.age) : "",
        leagueId: player.leagueId ? String(player.leagueId) : "",
        club: player.club ?? "",
        contractUntil: player.contractUntil ?? "",
        status: player.status as "scouted" | "monitored" | "our_player",
        marketValue: player.marketValue ? String(player.marketValue) : "",
        minutesPlayed: (player as { minutesPlayed?: number | null }).minutesPlayed ? String((player as { minutesPlayed?: number | null }).minutesPlayed) : "",
        matchesPlayed: (player as { matchesPlayed?: number | null }).matchesPlayed ? String((player as { matchesPlayed?: number | null }).matchesPlayed) : "",
        photoUrl: player.photoUrl ?? "",
        notes: player.notes ?? "",
      });

      const loaded: KpiValues = {};
      KPI_GROUPS.forEach(({ key }) => {
        const grp = (player as Record<string, unknown>)[key] as Record<string, number> | null;
        if (grp) loaded[key] = Object.fromEntries(Object.entries(grp).map(([k, v]) => [k, String(v)]));
      });
      setKpiValues(loaded);
    }
  }, [player]);

  const toggleKpi = (key: string) => setOpenKpis((p) => ({ ...p, [key]: !p[key] }));

  const setKpiField = (group: string, field: string, val: string) => {
    setKpiValues((prev) => ({ ...prev, [group]: { ...prev[group], [field]: val } }));
  };

  const buildKpi = (group: string) => {
    const grp = kpiValues[group];
    if (!grp) return null;
    const result: Record<string, number> = {};
    for (const [k, v] of Object.entries(grp)) {
      const n = parseFloat(v);
      if (!isNaN(n)) result[k] = n;
    }
    return Object.keys(result).length > 0 ? result : null;
  };

  const onSubmit = (data: FormData) => {
    updatePlayer.mutate(
      {
        id: numId,
        data: {
          name: data.name,
          nationality: data.nationality || null,
          position: data.position || null,
          age: data.age ? parseInt(data.age, 10) : null,
          leagueId: data.leagueId && data.leagueId !== "none" ? parseInt(data.leagueId, 10) : null,
          club: data.club || null,
          contractUntil: data.contractUntil || null,
          status: data.status,
          marketValue: data.marketValue ? parseFloat(data.marketValue) : null,
          minutesPlayed: data.minutesPlayed ? parseInt(data.minutesPlayed, 10) : null,
          matchesPlayed: data.matchesPlayed ? parseInt(data.matchesPlayed, 10) : null,
          photoUrl: data.photoUrl || null,
          notes: data.notes || null,
          kpiAttack: buildKpi("kpiAttack"),
          kpiCreation: buildKpi("kpiCreation"),
          kpiPasses: buildKpi("kpiPasses"),
          kpi1x1: buildKpi("kpi1x1"),
          kpiDefense: buildKpi("kpiDefense"),
          kpiDiscipline: buildKpi("kpiDiscipline"),
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListPlayersQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetPlayerQueryKey(numId) });
          toast({ title: "Jogador atualizado com sucesso" });
          setLocation(`/players/${numId}`);
        },
        onError: () => toast({ title: "Erro ao atualizar jogador", variant: "destructive" }),
      }
    );
  };

  if (isLoading) return <div className="p-6"><Skeleton className="h-96" /></div>;

  return (
    <div className="p-6 max-w-3xl space-y-5">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => setLocation(`/players/${numId}`)}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Editar Jogador</h1>
          <p className="text-sm text-muted-foreground">{player?.name}</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <Card className="border-card-border">
            <CardHeader><CardTitle className="text-base">Informações Gerais</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem className="col-span-2"><FormLabel>Nome Completo *</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="nationality" render={({ field }) => (
                  <FormItem><FormLabel>Nacionalidade</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="position" render={({ field }) => (
                  <FormItem><FormLabel>Posição</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="age" render={({ field }) => (
                  <FormItem><FormLabel>Idade</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="club" render={({ field }) => (
                  <FormItem><FormLabel>Clube Atual</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="leagueId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Liga</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value} key={`league-${field.value}-${leagues?.length ?? 0}`}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="none">— Sem liga —</SelectItem>
                        {leagues?.map((l) => <SelectItem key={l.id} value={String(l.id)}>{l.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="contractUntil" render={({ field }) => (
                  <FormItem><FormLabel>Contrato até</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="status" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="scouted">Monitorado</SelectItem>
                        <SelectItem value="monitored">Para Contratar</SelectItem>
                        <SelectItem value="our_player">Nosso Jogador</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="minutesPlayed" render={({ field }) => (
                  <FormItem><FormLabel>Minutos Jogados</FormLabel><FormControl><Input type="number" placeholder="Ex: 1800" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="matchesPlayed" render={({ field }) => (
                  <FormItem><FormLabel>Partidas Jogadas</FormLabel><FormControl><Input type="number" placeholder="Ex: 20" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="marketValue" render={({ field }) => (
                  <FormItem><FormLabel>Valor de Mercado (R$)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="photoUrl" render={({ field }) => (
                  <FormItem className="col-span-2"><FormLabel>URL da Foto</FormLabel><FormControl><Input placeholder="https://..." {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="notes" render={({ field }) => (
                  <FormItem className="col-span-2"><FormLabel>Observações</FormLabel><FormControl><Textarea className="resize-none" rows={3} {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
            </CardContent>
          </Card>

          <Card className="border-card-border">
            <CardHeader><CardTitle className="text-base">KPIs por Grupo</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {KPI_GROUPS.map(({ key, label, fields }) => {
                const filledCount = fields.filter((f) => kpiValues[key]?.[f.key] !== undefined && kpiValues[key][f.key] !== "").length;
                return (
                  <div key={key} className="border border-border rounded-lg overflow-hidden">
                    <button type="button" onClick={() => toggleKpi(key)} className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/40 transition-colors text-left">
                      <span className="text-sm font-medium text-foreground">{label}</span>
                      <div className="flex items-center gap-2">
                        {filledCount > 0 && <span className="text-xs text-muted-foreground">{filledCount}/{fields.length} preenchidos</span>}
                        {openKpis[key] ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                      </div>
                    </button>
                    {openKpis[key] && (
                      <div className="border-t border-border p-4 bg-muted/20">
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                          {fields.map((f) => (
                            <div key={f.key}>
                              <label className="text-xs font-medium text-muted-foreground block mb-1">
                                {f.label}{f.suffix ? ` (${f.suffix})` : ""}
                              </label>
                              <Input
                                type="number"
                                step="0.01"
                                placeholder="—"
                                className="h-8 text-xs"
                                value={kpiValues[key]?.[f.key] ?? ""}
                                onChange={(e) => setKpiField(key, f.key, e.target.value)}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button type="submit" disabled={updatePlayer.isPending}>{updatePlayer.isPending ? "Salvando..." : "Salvar Alterações"}</Button>
            <Button type="button" variant="outline" onClick={() => setLocation(`/players/${numId}`)}>Cancelar</Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
