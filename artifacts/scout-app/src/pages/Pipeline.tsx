import { useState } from "react";
import { Plus, GitBranch, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import { Link } from "wouter";
import {
  useListPipeline,
  useCreatePipelineEntry,
  useUpdatePipelineEntry,
  useListPlayers,
  getListPipelineQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const STAGES = [
  { key: "interest", label: "Interesse", color: "bg-slate-100 border-slate-200 dark:bg-slate-800/40 dark:border-slate-700" },
  { key: "contact", label: "Contato", color: "bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800" },
  { key: "negotiation", label: "Negociacao", color: "bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800" },
  { key: "board_approval", label: "Aprovacao Diretoria", color: "bg-purple-50 border-purple-200 dark:bg-purple-900/20 dark:border-purple-800" },
  { key: "signed", label: "Assinado", color: "bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800" },
  { key: "rejected", label: "Rejeitado", color: "bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800" },
];

export default function Pipeline() {
  const { data: pipeline, isLoading } = useListPipeline();
  const { data: players } = useListPlayers({ status: "monitored" });
  const createEntry = useCreatePipelineEntry();
  const updateEntry = useUpdatePipelineEntry();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [addOpen, setAddOpen] = useState(false);
  const [editEntry, setEditEntry] = useState<{ id: number; playerId: number; stage: string; notes: string | null } | null>(null);
  const [formPlayerId, setFormPlayerId] = useState("");
  const [formStage, setFormStage] = useState("interest");
  const [formNotes, setFormNotes] = useState("");

  const handleCreate = () => {
    if (!formPlayerId) return;
    createEntry.mutate(
      { data: { playerId: parseInt(formPlayerId, 10), stage: formStage as Parameters<typeof createEntry.mutate>[0]["data"]["stage"], notes: formNotes || null } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListPipelineQueryKey() });
          toast({ title: "Jogador adicionado ao pipeline" });
          setAddOpen(false);
          setFormPlayerId("");
          setFormNotes("");
          setFormStage("interest");
        },
        onError: () => toast({ title: "Erro ao adicionar", variant: "destructive" }),
      }
    );
  };

  const handleUpdate = () => {
    if (!editEntry) return;
    updateEntry.mutate(
      { id: editEntry.id, data: { playerId: editEntry.playerId, stage: editEntry.stage as Parameters<typeof updateEntry.mutate>[0]["data"]["stage"], notes: editEntry.notes || null } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListPipelineQueryKey() });
          toast({ title: "Pipeline atualizado" });
          setEditEntry(null);
        },
        onError: () => toast({ title: "Erro ao atualizar", variant: "destructive" }),
      }
    );
  };

  const moveStage = (entry: { id: number; playerId: number; stage: string; notes: string | null }, direction: number) => {
    const idx = STAGES.findIndex((s) => s.key === entry.stage);
    const newIdx = Math.max(0, Math.min(STAGES.length - 1, idx + direction));
    if (newIdx === idx) return;
    updateEntry.mutate(
      { id: entry.id, data: { playerId: entry.playerId, stage: STAGES[newIdx].key as Parameters<typeof updateEntry.mutate>[0]["data"]["stage"], notes: entry.notes || null } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListPipelineQueryKey() });
        },
      }
    );
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Pipeline de Contratacao</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Acompanhe o status das negociacoes com jogadores monitorados</p>
        </div>
        <Button data-testid="button-add-pipeline" onClick={() => setAddOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Adicionar ao Pipeline
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-48 rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {STAGES.map((stage) => {
            const entries = pipeline?.filter((p) => p.stage === stage.key) ?? [];
            return (
              <div key={stage.key} className={`rounded-xl border p-3 ${stage.color} min-h-48`}>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-semibold text-foreground">{stage.label}</p>
                  <Badge variant="secondary" className="text-[10px] h-4 px-1.5">{entries.length}</Badge>
                </div>
                <div className="space-y-2">
                  {entries.map((entry) => (
                    <div
                      key={entry.id}
                      data-testid={`card-pipeline-${entry.id}`}
                      className="bg-card border border-card-border rounded-lg p-2.5 shadow-sm"
                    >
                      <Link href={`/players/${entry.playerId}`}>
                        <p className="text-xs font-semibold text-foreground hover:text-primary cursor-pointer leading-tight">{entry.playerName}</p>
                      </Link>
                      {entry.notes && <p className="text-[10px] text-muted-foreground mt-1 line-clamp-2">{entry.notes}</p>}
                      <div className="flex gap-1 mt-2">
                        <button
                          onClick={() => moveStage(entry, -1)}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-muted hover:bg-muted/80 text-muted-foreground transition-colors"
                          title="Voltar etapa"
                        >
                          &lsaquo;
                        </button>
                        <button
                          onClick={() => setEditEntry({ id: entry.id, playerId: entry.playerId, stage: entry.stage, notes: entry.notes ?? null })}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-muted hover:bg-muted/80 text-muted-foreground transition-colors flex-1"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => moveStage(entry, 1)}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-muted hover:bg-muted/80 text-muted-foreground transition-colors"
                          title="Avançar etapa"
                        >
                          &rsaquo;
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Adicionar ao Pipeline</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Jogador</Label>
              <Select value={formPlayerId} onValueChange={setFormPlayerId}>
                <SelectTrigger data-testid="select-pipeline-player">
                  <SelectValue placeholder="Selecione o jogador" />
                </SelectTrigger>
                <SelectContent>
                  {players?.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Etapa</Label>
              <Select value={formStage} onValueChange={setFormStage}>
                <SelectTrigger data-testid="select-pipeline-stage">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STAGES.map((s) => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Notas</Label>
              <Textarea value={formNotes} onChange={(e) => setFormNotes(e.target.value)} placeholder="Observacoes sobre a negociacao..." className="resize-none" rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancelar</Button>
            <Button onClick={handleCreate} disabled={createEntry.isPending || !formPlayerId}>
              {createEntry.isPending ? "Adicionando..." : "Adicionar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      {editEntry && (
        <Dialog open={!!editEntry} onOpenChange={() => setEditEntry(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Editar Pipeline</DialogTitle></DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label>Etapa</Label>
                <Select value={editEntry.stage} onValueChange={(v) => setEditEntry({ ...editEntry, stage: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STAGES.map((s) => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Notas</Label>
                <Textarea value={editEntry.notes ?? ""} onChange={(e) => setEditEntry({ ...editEntry, notes: e.target.value })} className="resize-none" rows={3} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditEntry(null)}>Cancelar</Button>
              <Button onClick={handleUpdate} disabled={updateEntry.isPending}>
                {updateEntry.isPending ? "Salvando..." : "Salvar"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
