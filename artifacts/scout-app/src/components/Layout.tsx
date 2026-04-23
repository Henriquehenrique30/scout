import { Link, useLocation } from "wouter";
import { LayoutDashboard, Globe, Users, GitBranch, ChevronRight, Trophy, LogOut, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUser, useClerk } from "@clerk/react";
import { useState, useEffect } from "react";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/leagues", label: "Ligas", icon: Globe },
  { href: "/players", label: "Base de Jogadores", icon: Users },
  { href: "/pipeline", label: "Pipeline", icon: GitBranch },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user } = useUser();
  const { signOut } = useClerk();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    fetch("/api/admin/check")
      .then((r) => r.json())
      .then((d) => setIsAdmin(d.isAdmin === true))
      .catch(() => {});
  }, [user?.id]);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside className="w-60 flex-shrink-0 flex flex-col bg-sidebar border-r border-sidebar-border">
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-sidebar-border">
          <div className="w-9 h-9 rounded-lg bg-sidebar-primary flex items-center justify-center flex-shrink-0">
            <Trophy className="w-5 h-5 text-sidebar-primary-foreground" />
          </div>
          <div>
            <p className="text-sm font-bold text-sidebar-foreground leading-tight">Scout Hub</p>
            <p className="text-xs text-sidebar-foreground/50 leading-tight">Dept. de Scouting</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {navItems.map(({ href, label, icon: Icon }) => {
            const isActive = href === "/" ? location === "/" : location.startsWith(href);
            return (
              <Link key={href} href={href}>
                <div
                  data-testid={`nav-${label.toLowerCase().replace(/\s+/g, "-")}`}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium cursor-pointer transition-colors",
                    isActive
                      ? "bg-sidebar-primary text-sidebar-primary-foreground"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  )}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span>{label}</span>
                  {isActive && <ChevronRight className="w-3.5 h-3.5 ml-auto" />}
                </div>
              </Link>
            );
          })}

          {/* Wyscout section label */}
          <div className="pt-4 pb-1 px-3">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/30">
              Ligas Wyscout
            </p>
          </div>
          <Link href="/leagues?type=wyscout">
            <div className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm cursor-pointer transition-colors",
              "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            )}>
              <Globe className="w-4 h-4 flex-shrink-0" />
              <span>Ligas Wyscout</span>
            </div>
          </Link>

          {/* Admin link */}
          {isAdmin && (
            <>
              <div className="pt-4 pb-1 px-3">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/30">
                  Sistema
                </p>
              </div>
              <Link href="/admin">
                <div className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm cursor-pointer transition-colors",
                  location === "/admin"
                    ? "bg-sidebar-primary text-sidebar-primary-foreground"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}>
                  <Shield className="w-4 h-4 flex-shrink-0" />
                  <span>Administração</span>
                  {location === "/admin" && <ChevronRight className="w-3.5 h-3.5 ml-auto" />}
                </div>
              </Link>
            </>
          )}
        </nav>

        {/* Footer / user */}
        <div className="px-3 py-3 border-t border-sidebar-border space-y-2">
          {user && (
            <div className="flex items-center gap-2 px-2">
              <div className="w-7 h-7 rounded-full bg-sidebar-primary flex items-center justify-center flex-shrink-0 text-sidebar-primary-foreground text-[10px] font-bold uppercase">
                {(user.firstName?.[0] ?? user.emailAddresses[0]?.emailAddress?.[0] ?? "?").toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-sidebar-foreground truncate">
                  {user.firstName ?? user.emailAddresses[0]?.emailAddress ?? "Utilizador"}
                </p>
              </div>
              <button
                onClick={() => signOut()}
                title="Sair"
                className="p-1 rounded hover:bg-sidebar-accent/50 text-sidebar-foreground/40 hover:text-sidebar-foreground/80 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <p className="text-[10px] text-sidebar-foreground/30 text-center">Scout Hub v1.0</p>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
