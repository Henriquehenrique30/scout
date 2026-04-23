import { useState, useEffect } from "react";
import { Shield, UserPlus, Trash2, Mail, Clock, Copy, Check, AlertCircle, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

interface ClerkUser {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  createdAt: number;
  lastSignInAt: number | null;
  imageUrl: string;
}

interface AdminCheck {
  isAdmin: boolean;
  userId: string | null;
  configured: boolean;
}

function formatDate(ts: number | null): string {
  if (!ts) return "—";
  return new Date(ts).toLocaleDateString("pt-PT", { day: "2-digit", month: "short", year: "numeric" });
}

function Avatar({ user }: { user: ClerkUser }) {
  const initials = ([user.firstName?.[0], user.lastName?.[0]].filter(Boolean).join("") ||
    user.email?.[0]?.toUpperCase()) ?? "?";
  return (
    <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold flex-shrink-0 overflow-hidden">
      {user.imageUrl ? (
        <img src={user.imageUrl} alt={initials} className="w-full h-full object-cover" />
      ) : (
        initials
      )}
    </div>
  );
}

export default function Admin() {
  const [adminCheck, setAdminCheck] = useState<AdminCheck | null>(null);
  const [users, setUsers] = useState<ClerkUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetch("/api/admin/check")
      .then((r) => r.json())
      .then((data) => {
        setAdminCheck(data);
        if (data.isAdmin) {
          return fetch("/api/admin/users").then((r) => r.json()).then(setUsers);
        }
      })
      .catch(() => toast({ title: "Erro ao carregar", variant: "destructive" }))
      .finally(() => setLoading(false));
  }, []);

  const handleCopyId = () => {
    if (!adminCheck?.userId) return;
    navigator.clipboard.writeText(adminCheck.userId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInvite = async () => {
    if (!inviteEmail.trim()) return;
    setInviting(true);
    try {
      const res = await fetch("/api/admin/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail.trim() }),
      });
      if (!res.ok) throw new Error("Erro");
      toast({ title: "Convite enviado!", description: `Email enviado para ${inviteEmail}` });
      setInviteEmail("");
    } catch {
      toast({ title: "Erro ao enviar convite", variant: "destructive" });
    } finally {
      setInviting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteUserId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/users/${deleteUserId}`, { method: "DELETE" });
      if (!res.ok && res.status !== 204) throw new Error("Erro");
      setUsers((prev) => prev.filter((u) => u.id !== deleteUserId));
      toast({ title: "Utilizador removido" });
      setDeleteUserId(null);
    } catch {
      toast({ title: "Erro ao remover", variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (!adminCheck?.isAdmin) {
    return (
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Shield className="w-6 h-6 text-primary" /> Administração
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Gestão de acessos ao Scout Hub</p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800 p-5 space-y-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-amber-900 dark:text-amber-100">
                {!adminCheck?.configured ? "Painel de admin não configurado" : "Acesso negado"}
              </p>
              <p className="text-xs text-amber-700 dark:text-amber-300">
                {!adminCheck?.configured
                  ? "Para activar o painel de administração, defina a variável de ambiente ADMIN_USER_IDS com o seu ID de utilizador Clerk."
                  : "O seu utilizador não tem permissão de administrador."}
              </p>
            </div>
          </div>
          {adminCheck?.userId && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-amber-800 dark:text-amber-200">O seu ID de utilizador:</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-xs bg-white dark:bg-black/20 border border-amber-200 dark:border-amber-700 rounded px-3 py-2 font-mono text-amber-900 dark:text-amber-100 break-all">
                  {adminCheck.userId}
                </code>
                <Button size="sm" variant="outline" className="flex-shrink-0 h-8" onClick={handleCopyId}>
                  {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                </Button>
              </div>
              <p className="text-[11px] text-amber-600 dark:text-amber-400">
                Copie este ID e adicione-o à variável de ambiente <code className="font-mono">ADMIN_USER_IDS</code> nas definições do projeto.
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Shield className="w-6 h-6 text-primary" /> Administração
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Gestão de acessos ao Scout Hub</p>
        </div>
        <Badge variant="secondary" className="gap-1.5">
          <Users className="w-3 h-3" />
          {users.length} {users.length === 1 ? "utilizador" : "utilizadores"}
        </Badge>
      </div>

      {/* Invite */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Convidar utilizador</h2>
        </div>
        <p className="text-xs text-muted-foreground">O utilizador receberá um email de convite para criar a sua conta no Scout Hub.</p>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Mail className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
            <Input
              className="pl-9"
              type="email"
              placeholder="email@exemplo.com"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleInvite()}
            />
          </div>
          <Button onClick={handleInvite} disabled={inviting || !inviteEmail.trim()}>
            {inviting ? "A enviar..." : "Enviar convite"}
          </Button>
        </div>
      </div>

      {/* Users list */}
      <div className="rounded-xl border border-border overflow-hidden">
        <div className="bg-muted/50 border-b border-border px-4 py-2.5">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Utilizadores com acesso</p>
        </div>
        {users.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground text-sm">Nenhum utilizador encontrado.</div>
        ) : (
          <div className="divide-y divide-border">
            {users.map((user) => (
              <div key={user.id} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/20 transition-colors">
                <Avatar user={user} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {[user.firstName, user.lastName].filter(Boolean).join(" ") || user.email || "—"}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">{user.email ?? "—"}</p>
                </div>
                <div className="hidden md:flex items-center gap-1 text-[11px] text-muted-foreground shrink-0">
                  <Clock className="w-3 h-3" />
                  Último acesso: {formatDate(user.lastSignInAt)}
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive hover:text-destructive hover:bg-destructive/10 h-7 px-2 flex-shrink-0"
                  onClick={() => setDeleteUserId(user.id)}
                  disabled={adminCheck.userId === user.id}
                  title={adminCheck.userId === user.id ? "Não pode remover a sua própria conta" : "Remover utilizador"}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Your ID card */}
      <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-1.5">
        <p className="text-xs font-semibold text-muted-foreground">O seu ID de administrador</p>
        <div className="flex items-center gap-2">
          <code className="flex-1 text-xs font-mono text-foreground bg-background border border-border rounded px-3 py-2 break-all">
            {adminCheck.userId}
          </code>
          <Button size="sm" variant="outline" className="h-8 flex-shrink-0" onClick={handleCopyId}>
            {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
          </Button>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Variável de ambiente: <code className="font-mono">ADMIN_USER_IDS</code>
        </p>
      </div>

      {/* Delete confirm */}
      <Dialog open={!!deleteUserId} onOpenChange={() => setDeleteUserId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Remover utilizador?</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            O utilizador perderá o acesso imediatamente. Esta ação não pode ser desfeita.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteUserId(null)}>Cancelar</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? "A remover..." : "Remover"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
