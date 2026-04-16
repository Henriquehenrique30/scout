import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import { ArrowLeft, Plus, X, ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreatePlayer, useListLeagues, getListPlayersQueryKey } from "@workspace/api-client-react";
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
  photoUrl: z.string().optional(),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const KPI_GROUPS = [
  { key: "kpiAttack", label: "Ataque" },
  { key: "kpiCreation", label: "Criacao" },
  { key: "kpi1x1", label: "1x1" },
  { key: "kpiDefense", label: "Defesa" },
  { key: "kpiGoalkeeper", label: "Goleiro" },
  { key: "kpiDiscipline", label: "Disciplina" },
];

type KpiData = Record<string, Record<string, string>>;

export default function PlayerNew() {
  const [, setLocation] = useLocation();
  const createPlayer = useCreatePlayer();
  const { data: leagues } = useListLeagues();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [kpiData, setKpiData] = useState<KpiData>({});
  const [openKpis, setOpenKpis] = useState<Record<string, boolean>>({});

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", nationality: "", position: "", age: "", leagueId: "", club: "", contractUntil: "", status: "scouted", marketValue: "", photoUrl: "", notes: "" },
  });

  const toggleKpi = (key: string) => setOpenKpis((p) => ({ ...p, [key]: !p[key] }));

  const addKpiRow = (group: string) => {
    setKpiData((prev) => ({
      ...prev,
      [group]: { ...prev[group], "": "" },
    }));
  };

  const updateKpiKey = (group: string, oldKey: string, newKey: string) => {
    setKpiData((prev) => {
      const grp = { ...prev[group] };
      const val = grp[oldKey];
      delete grp[oldKey];
      grp[newKey] = val ?? "";
      return { ...prev, [group]: grp };
    });
  };

  const updateKpiValue = (group: string, key: string, value: string) => {
    setKpiData((prev) => ({
      ...prev,
      [group]: { ...prev[group], [key]: value },
    }));
  };

  const removeKpiRow = (group: string, key: string) => {
    setKpiData((prev) => {
      const grp = { ...prev[group] };
      delete grp[key];
      return { ...prev, [group]: grp };
    });
  };

  const onSubmit = (data: FormData) => {
    const toNumericKpi = (grp: Record<string, string>) =>
      Object.fromEntries(Object.entries(grp).filter(([k]) => k).map(([k, v]) => [k, parseFloat(v) || 0]));

    createPlayer.mutate(
      {
        data: {
          name: data.name,
          nationality: data.nationality || null,
          position: data.position || null,
          age: data.age ? parseInt(data.age, 10) : null,
          leagueId: data.leagueId ? parseInt(data.leagueId, 10) : null,
          club: data.club || null,
          contractUntil: data.contractUntil || null,
          status: data.status,
          marketValue: data.marketValue ? parseFloat(data.marketValue) : null,
          photoUrl: data.photoUrl || null,
          notes: data.notes || null,
          kpiAttack: kpiData.kpiAttack ? toNumericKpi(kpiData.kpiAttack) : null,
          kpiCreation: kpiData.kpiCreation ? toNumericKpi(kpiData.kpiCreation) : null,
          kpi1x1: kpiData.kpi1x1 ? toNumericKpi(kpiData.kpi1x1) : null,
          kpiDefense: kpiData.kpiDefense ? toNumericKpi(kpiData.kpiDefense) : null,
          kpiGoalkeeper: kpiData.kpiGoalkeeper ? toNumericKpi(kpiData.kpiGoalkeeper) : null,
          kpiDiscipline: kpiData.kpiDiscipline ? toNumericKpi(kpiData.kpiDiscipline) : null,
        },
      },
      {
        onSuccess: (player) => {
          queryClient.invalidateQueries({ queryKey: getListPlayersQueryKey() });
          toast({ title: "Jogador cadastrado com sucesso" });
          setLocation(`/players/${player.id}`);
        },
        onError: () => toast({ title: "Erro ao cadastrar jogador", variant: "destructive" }),
      }
    );
  };

  return (
    <div className="p-6 max-w-3xl space-y-5">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/players")}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Novo Jogador</h1>
          <p className="text-sm text-muted-foreground">Cadastrar jogador na base de dados</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <Card className="border-card-border">
            <CardHeader><CardTitle className="text-base">Informacoes Gerais</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Nome Completo *</FormLabel>
                    <FormControl><Input data-testid="input-player-name" placeholder="Nome do jogador" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="nationality" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nacionalidade</FormLabel>
                    <FormControl><Input data-testid="input-player-nationality" placeholder="Ex: Brasileiro" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="position" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Posicao</FormLabel>
                    <FormControl><Input data-testid="input-player-position" placeholder="Ex: Atacante" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="age" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Idade</FormLabel>
                    <FormControl><Input data-testid="input-player-age" type="number" placeholder="Ex: 23" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="club" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Clube Atual</FormLabel>
                    <FormControl><Input data-testid="input-player-club" placeholder="Ex: Flamengo" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="leagueId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Liga</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-player-league">
                          <SelectValue placeholder="Selecione a liga" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {leagues?.map((l) => (
                          <SelectItem key={l.id} value={String(l.id)}>{l.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="contractUntil" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contrato ate</FormLabel>
                    <FormControl><Input data-testid="input-player-contract" type="date" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="status" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status *</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-player-status">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="scouted">Monitorado</SelectItem>
                        <SelectItem value="monitored">Para Contratar</SelectItem>
                        <SelectItem value="our_player">Nosso Jogador</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="marketValue" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Valor de Mercado (R$)</FormLabel>
                    <FormControl><Input data-testid="input-player-value" type="number" placeholder="Ex: 500000" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="photoUrl" render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>URL da Foto</FormLabel>
                    <FormControl><Input placeholder="https://..." {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="notes" render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Observacoes</FormLabel>
                    <FormControl><Textarea data-testid="textarea-player-notes" placeholder="Notas sobre o jogador..." className="resize-none" rows={3} {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
            </CardContent>
          </Card>

          {/* KPI Groups */}
          <Card className="border-card-border">
            <CardHeader><CardTitle className="text-base">KPIs por Grupo</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {KPI_GROUPS.map(({ key, label }) => (
                <div key={key} className="border border-border rounded-lg overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleKpi(key)}
                    className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/40 transition-colors text-left"
                  >
                    <span className="text-sm font-medium text-foreground">{label}</span>
                    <div className="flex items-center gap-2">
                      {Object.keys(kpiData[key] ?? {}).length > 0 && (
                        <span className="text-xs text-muted-foreground">{Object.keys(kpiData[key]).length} metricas</span>
                      )}
                      {openKpis[key] ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                    </div>
                  </button>
                  {openKpis[key] && (
                    <div className="border-t border-border p-3 space-y-2 bg-muted/20">
                      {Object.entries(kpiData[key] ?? {}).map(([k, v], idx) => (
                        <div key={idx} className="flex gap-2 items-center">
                          <Input
                            placeholder="Metrica"
                            value={k}
                            onChange={(e) => updateKpiKey(key, k, e.target.value)}
                            className="flex-1 h-8 text-xs"
                          />
                          <Input
                            placeholder="Valor"
                            type="number"
                            value={v}
                            onChange={(e) => updateKpiValue(key, k, e.target.value)}
                            className="w-24 h-8 text-xs"
                          />
                          <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeKpiRow(key, k)}>
                            <X className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      ))}
                      <Button type="button" variant="outline" size="sm" className="text-xs h-7" onClick={() => addKpiRow(key)}>
                        <Plus className="w-3 h-3 mr-1" />
                        Adicionar metrica
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button type="submit" data-testid="button-submit-player" disabled={createPlayer.isPending}>
              {createPlayer.isPending ? "Salvando..." : "Cadastrar Jogador"}
            </Button>
            <Button type="button" variant="outline" onClick={() => setLocation("/players")}>Cancelar</Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
