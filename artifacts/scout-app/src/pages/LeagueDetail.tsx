import { Link, useLocation, useParams } from "wouter";
import { useRef, useState } from "react";
import { ArrowLeft, FileUp, Pencil, Upload, Globe, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetLeague, getGetLeagueQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  scouted: { label: "Monitorado", className: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300" },
  monitored: { label: "Para Contratar", className: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300" },
  our_player: { label: "Nosso Jogador", className: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300" },
};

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
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setXlsxFile(file);
  };

  const clearFile = () => {
    setXlsxFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleImport = async () => {
    if (!xlsxFile) return;
    setImporting(true);
    try {
      const fd = new FormData();
      fd.append("file", xlsxFile);
      const res = await fetch(`/api/leagues/${numId}/import-xlsx`, { method: "POST", body: fd });
      const result = await res.json();
      toast({ title: `${result.imported ?? 0} jogadores importados` });
      clearFile();
      setShowImport(false);
      queryClient.invalidateQueries({ queryKey: getGetLeagueQueryKey(numId) });
    } catch {
      toast({ title: "Erro na importação", variant: "destructive" });
    } finally {
      setImporting(false);
    }
  };

  if (isLoading) return <div className="p-6"><Skeleton className="h-96" /></div>;
  if (!league) return <div className="p-6 text-muted-foreground">Liga nao encontrada</div>;

  return (
    <div className="p-6 space-y-6">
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

      {/* Info */}
      <div className="flex gap-4">
        <div className="flex items-center gap-2">
          <Badge variant="outline">{league.type === "wyscout" ? "Wyscout" : "Base"}</Badge>
        </div>
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <Users className="w-4 h-4" />
          {league.playerCount} jogadores
        </div>
      </div>

      {/* XLSX Import */}
      {showImport && (
        <Card className="border-card-border border-primary/30 bg-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Importar Jogadores via Excel (.xlsx)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="hidden"
              onChange={handleFileChange}
            />
            {xlsxFile ? (
              <div className="flex items-center gap-2 rounded-md border border-primary/40 bg-background px-3 py-2.5">
                <FileUp className="w-4 h-4 text-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-primary font-medium truncate">{xlsxFile.name}</p>
                  <p className="text-xs text-muted-foreground">{(xlsxFile.size / 1024).toFixed(1)} KB</p>
                </div>
                <button type="button" onClick={clearFile} className="text-muted-foreground hover:text-foreground shrink-0">
                  <X className="w-4 h-4" />
                </button>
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
            <div className="flex gap-2">
              <Button size="sm" onClick={handleImport} disabled={importing || !xlsxFile}>
                {importing ? "Importando..." : "Importar"}
              </Button>
              <Button size="sm" variant="outline" onClick={() => { setShowImport(false); clearFile(); }}>Cancelar</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Players table */}
      <Card className="border-card-border">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="w-4 h-4" />
            Jogadores da Liga
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {!league.players || league.players.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Users className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Nenhum jogador nesta liga.</p>
              <p className="text-xs mt-1">Importe dados via CSV ou cadastre um jogador manualmente.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Nome</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Posicao</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Clube</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Idade</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {league.players.map((p, i) => (
                    <tr key={p.id} className={`border-b border-border last:border-0 hover:bg-muted/30 transition-colors ${i % 2 === 0 ? "" : "bg-muted/10"}`}>
                      <td className="px-4 py-2.5">
                        <Link href={`/players/${p.id}`}>
                          <span className="font-medium text-primary hover:underline cursor-pointer">{p.name}</span>
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">{p.position ?? "—"}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">{p.club ?? "—"}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">{p.age ?? "—"}</td>
                      <td className="px-4 py-2.5">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${STATUS_LABELS[p.status]?.className}`}>
                          {STATUS_LABELS[p.status]?.label ?? p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
