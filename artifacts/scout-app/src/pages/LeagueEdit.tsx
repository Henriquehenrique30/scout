import { useLocation, useParams } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetLeague, useUpdateLeague, getListLeaguesQueryKey, getGetLeagueQueryKey } from "@workspace/api-client-react";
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

export default function LeagueEdit() {
  const { id } = useParams();
  const numId = parseInt(id ?? "", 10);
  const [, setLocation] = useLocation();
  const { data: league, isLoading } = useGetLeague(numId, { query: { enabled: !!numId, queryKey: getGetLeagueQueryKey(numId) } });
  const updateLeague = useUpdateLeague();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", country: "", type: "base", competitionLevel: "profissional", logoUrl: "", season: "" },
  });

  useEffect(() => {
    if (league) {
      form.reset({
        name: league.name,
        country: league.country,
        type: league.type as "base" | "wyscout",
        competitionLevel: (league.competitionLevel ?? "profissional") as "base" | "profissional",
        logoUrl: league.logoUrl ?? "",
        season: league.season ?? "",
      });
    }
  }, [league]);

  const onSubmit = (data: FormData) => {
    updateLeague.mutate(
      {
        id: numId,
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
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListLeaguesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetLeagueQueryKey(numId) });
          toast({ title: "Liga atualizada com sucesso" });
          setLocation(`/leagues/${numId}`);
        },
        onError: () => toast({ title: "Erro ao atualizar liga", variant: "destructive" }),
      }
    );
  };

  if (isLoading) return <div className="p-6"><Skeleton className="h-96" /></div>;

  return (
    <div className="p-6 max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={() => setLocation(`/leagues/${numId}`)}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Editar Liga</h1>
          <p className="text-sm text-muted-foreground">{league?.name}</p>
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
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="country" render={({ field }) => (
                  <FormItem>
                    <FormLabel>País</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="competitionLevel" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nível da Competição</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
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
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue /></SelectTrigger>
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
                    <FormControl><Input placeholder="Ex: 2024/25" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="logoUrl" render={({ field }) => (
                  <FormItem>
                    <FormLabel>URL do Logo</FormLabel>
                    <FormControl><Input placeholder="https://..." {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <div className="flex gap-3 pt-2">
                <Button type="submit" disabled={updateLeague.isPending}>
                  {updateLeague.isPending ? "Salvando..." : "Salvar Alterações"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setLocation(`/leagues/${numId}`)}>Cancelar</Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
