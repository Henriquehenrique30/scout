import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRef, useState } from "react";
import { ArrowLeft, FileUp, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreateLeague, getListLeaguesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const schema = z.object({
  name: z.string().min(1, "Nome obrigatorio"),
  country: z.string().min(1, "Pais obrigatorio"),
  type: z.enum(["base", "wyscout"]),
  competitionLevel: z.enum(["base", "profissional"]),
  logoUrl: z.string().url("URL invalida").or(z.literal("")).optional(),
  season: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function LeagueNew() {
  const [, setLocation] = useLocation();
  const [xlsxFile, setXlsxFile] = useState<File | null>(null);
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

  const createLeague = useCreateLeague();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", country: "", type: "base", competitionLevel: "profissional", logoUrl: "", season: "" },
  });

  const onSubmit = async (data: FormData) => {
    createLeague.mutate(
      {
        data: {
          name: data.name,
          country: data.country,
          type: data.type,
          competitionLevel: data.competitionLevel,
          logoUrl: data.logoUrl || null,
          season: data.season || null,
        },
      },
      {
        onSuccess: async (league) => {
          queryClient.invalidateQueries({ queryKey: getListLeaguesQueryKey() });
          if (xlsxFile) {
            setImporting(true);
            try {
              const fd = new FormData();
              fd.append("file", xlsxFile);
              const res = await fetch(`/api/leagues/${league.id}/import-xlsx`, { method: "POST", body: fd });
              const result = await res.json();
              toast({
                title: "Liga criada com sucesso",
                description: `${result.imported ?? 0} jogadores importados do arquivo`,
              });
            } catch {
              toast({ title: "Liga criada, mas falha na importação", variant: "destructive" });
            } finally {
              setImporting(false);
              setLocation(`/leagues/${league.id}`);
            }
          } else {
            toast({ title: "Liga criada com sucesso" });
            setLocation(`/leagues/${league.id}`);
          }
        },
        onError: () => toast({ title: "Erro ao criar liga", variant: "destructive" }),
      }
    );
  };

  const type = form.watch("type");

  return (
    <div className="p-6 max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/leagues")}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Nova Liga</h1>
          <p className="text-sm text-muted-foreground">Cadastrar uma nova liga para monitoramento</p>
        </div>
      </div>

      <Card className="border-card-border">
        <CardHeader><CardTitle className="text-base">Dados da Liga</CardTitle></CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome da Liga</FormLabel>
                    <FormControl><Input data-testid="input-league-name" placeholder="Ex: Serie A" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="country" render={({ field }) => (
                  <FormItem>
                    <FormLabel>País</FormLabel>
                    <FormControl><Input data-testid="input-league-country" placeholder="Ex: Brasil" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="competitionLevel" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nível da Competição</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-competition-level">
                          <SelectValue placeholder="Selecione o nível" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="profissional">Profissional</SelectItem>
                        <SelectItem value="base">Base</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="type" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fonte de Dados</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-league-type">
                          <SelectValue placeholder="Selecione o tipo" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="base">Dados próprios</SelectItem>
                        <SelectItem value="wyscout">Wyscout</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="season" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Temporada</FormLabel>
                    <FormControl><Input data-testid="input-league-season" placeholder="Ex: 2024/25" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="logoUrl" render={({ field }) => (
                  <FormItem>
                    <FormLabel>URL do Logo</FormLabel>
                    <FormControl><Input data-testid="input-league-logo" placeholder="https://..." {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              {type === "wyscout" && (
                <div className="border rounded-lg p-4 bg-muted/30 space-y-3">
                  <div className="flex items-center gap-2">
                    <Upload className="w-4 h-4 text-muted-foreground" />
                    <p className="text-sm font-medium">Importar Jogadores (Excel .xlsx)</p>
                    <span className="text-xs text-muted-foreground">— opcional</span>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  {xlsxFile ? (
                    <div className="flex items-center gap-2 rounded-md border border-primary/40 bg-primary/5 px-3 py-2.5">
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
                      className="w-full flex flex-col items-center justify-center gap-1.5 rounded-md border-2 border-dashed border-border hover:border-primary/50 hover:bg-primary/5 transition-colors py-6 text-muted-foreground"
                    >
                      <FileUp className="w-6 h-6" />
                      <span className="text-sm font-medium">Clique para selecionar o arquivo .xlsx</span>
                      <span className="text-xs">Arquivo exportado do Wyscout com os KPIs dos jogadores</span>
                    </button>
                  )}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <Button type="submit" data-testid="button-submit-league" disabled={createLeague.isPending || importing}>
                  {importing ? "Importando..." : createLeague.isPending ? "Salvando..." : "Criar Liga"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setLocation("/leagues")}>Cancelar</Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
