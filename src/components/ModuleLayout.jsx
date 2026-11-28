import { Link, Outlet } from "@tanstack/react-router";
import { Users, Cpu, FileText, Snowflake, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/AuthContext";
import IntegrationBanner from "@/components/IntegrationBanner";

const tabs = [
  { to: "/pessoas", label: "Pessoas", icon: Users },
  { to: "/equipamentos", label: "Cadastro de Terminal", icon: Cpu },
  { to: "/relatorios", label: "Relatórios de acesso", icon: FileText },
];

export default function ModuleLayout() {
  const { logout } = useAuth();
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/60 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-primary/15 text-primary grid place-items-center">
            <Snowflake className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground leading-none">Nobriportal · Módulo Acesso</p>
            <h1 className="text-base sm:text-lg font-semibold truncate">Gestão de Acesso à Câmara Fria</h1>
          </div>
          <Button variant="ghost" size="icon" onClick={() => logout()} title="Sair">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
        <nav className="mx-auto max-w-6xl px-4 flex gap-1 overflow-x-auto">
          {tabs.map((t) => (
            <Link
              key={t.to}
              to={t.to}
              className="flex items-center gap-2 px-3 py-2.5 text-sm text-muted-foreground border-b-2 border-transparent whitespace-nowrap transition-colors hover:text-foreground"
              activeProps={{ className: "!text-primary !border-primary" }}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <IntegrationBanner />
        <Outlet />
      </main>
    </div>
  );
}