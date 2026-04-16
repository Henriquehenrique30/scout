import { Link, useLocation, useParams } from "wouter";
import { useRef, useState } from "react";
import { ArrowLeft, FileUp, Pencil, Upload, Globe, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useGetLeague, useImportLeagueCsv, getGetLeagueQueryKey } from "@workspace/api-client-react";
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
  const importCsv = useImportLeagueCsv();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [csvData, setCsvData] = useState("");
  const [csvFileName, setCsvFileName] = useState("");
  const [showCsv, setShowCsv] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => setCsvData((ev.target?.result as string) ?? "");
    reader.readAsText(file, "UTF-8");
  };

  const clearFile = () => {
    setCsvData("");
    setCsvFileName("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleImport = () => {
    if (!csvData.trim()) return;
    importCsv.mutate(
      { id: numId, data: { csvData } },
      {
        onSuccess: (result) => {
          toast({ title: `${result.imported} jogadores importados` });
          setCsvData("");
          setCsvFileName("");
          setShowCsv(false);
          queryClient.invalidateQueries({ queryKey: getGetLeagueQueryKey(numId) });
        },
        onError: () => toast({ title: "Erro na importacao", variant: "destructive" }),
      }
    );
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
          <Button variant="outline" size="sm" onClick={() => setShowCsv(!showCsv)}>
            <Upload className="w-4 h-4 mr-2" />
            Importar CSV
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

      {/* CSV Import */}
      {showCsv && (
        <Card className="border-card-border border-primary/30 bg-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Importar Jogadores via CSV (Wyscout)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleFileChange}
            />

            {/* File status or drop zone */}
            {csvFileName ? (
              <div className="flex items-center gap-2 rounded-md border border-primary/40 bg-background px-3 py-2">
                <FileUp className="w-4 h-4 text-primary shrink-0" />
                <span className="text-sm flex-1 truncate text-primary font-medium">{csvFileName}</span>
                <button type="button" onClick={clearFile} className="text-muted-foreground hover:text-foreground">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex flex-col items-center justify-center gap-1.5 rounded-md border-2 border-dashed border-primary/30 hover:border-primary/60 hover:bg-primary/5 transition-colors py-4 text-muted-foreground"
              >
                <FileUp className="w-5 h-5" />
                <span className="text-sm font-medium">Clique para selecionar o arquivo .csv</span>
                <span className="text-xs">ou cole o conteudo abaixo</span>
              </button>
            )}

            <Textarea
              data-testid="textarea-import-csv"
              value={csvData}
              onChange={(e) => { setCsvData(e.target.value); setCsvFileName(""); }}
              placeholder="Player,Position,Team,Age,Nationality,..."
              className="font-mono text-xs h-28"
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleImport} disabled={importCsv.isPending || !csvData.trim()}>
                {importCsv.isPending ? "Importando..." : "Importar"}
              </Button>
              <Button size="sm" variant="outline" onClick={() => { setShowCsv(false); clearFile(); }}>Cancelar</Button>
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
