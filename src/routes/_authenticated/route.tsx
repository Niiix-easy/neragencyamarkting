import { createFileRoute, Link, Outlet, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  BarChart3, BellRing, Briefcase, ClipboardCheck, CreditCard, FolderKanban, KeyRound, LifeBuoy, ListTodo, Home, FileEdit, Package, Clock, BadgeCheck, AlertTriangle, Receipt, Gauge, Building2, DollarSign, FileCheck, FileText, History, Layers, LayoutDashboard, LogOut, Menu, Target, UserCheck, Users, X,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { OrgProvider, useOrg, type Area } from "@/lib/org";
import { Logo } from "@/components/ner/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  component: () => (
    <OrgProvider>
      <Shell />
    </OrgProvider>
  ),
});

type NavItem = { to: string; label: string; icon: typeof LayoutDashboard; area?: Area; staffOnly?: boolean };
const NAV: { group: string; items: NavItem[] }[] = [
  { group: "", items: [{ to: "/dashboard", label: "Dashboard Executivo", icon: LayoutDashboard }, { to: "/gestor", label: "Painel do gestor", icon: Building2, area: "approve" }, { to: "/minha-area", label: "Minha área", icon: Home, area: "portal" }, { to: "/minhas-metas", label: "Metas da unidade", icon: Home, area: "portal" }] },
  {
    group: "NER Business",
    items: [
      { to: "/crm", label: "CRM & Leads", icon: Briefcase, area: "crm" },
      { to: "/pipeline", label: "Pipeline Comercial", icon: Target, area: "crm" },
      { to: "/qualificacao", label: "Qualificação & Planos", icon: ClipboardCheck, area: "crm" },
      { to: "/planos", label: "Planos Digital Studio", icon: Layers, staffOnly: true },
      { to: "/propostas", label: "Propostas", icon: FileText, staffOnly: true },
      { to: "/contratos", label: "Contratos", icon: FileCheck },
      { to: "/financeiro", label: "Financeiro & P&L", icon: DollarSign, area: "finance" },
      { to: "/lancamentos", label: "Lançamentos", icon: Receipt, area: "finance" },
      { to: "/receita", label: "Receita & P&L mensal", icon: BarChart3, area: "finance" },
      { to: "/kpis-mensais", label: "KPIs mensais", icon: Gauge, area: "finance" },
      { to: "/desempenho-mensal", label: "Desempenho por mês", icon: BarChart3, area: "finance" },
      { to: "/desempenho-financeiro", label: "Desempenho financeiro por unidade", icon: Building2, area: "finance" },
      { to: "/desempenho-categorias", label: "Desempenho por categoria", icon: BarChart3, area: "finance" },
      { to: "/planejamento", label: "Planejamento financeiro", icon: FileEdit, area: "finance" },
      { to: "/real-previsto", label: "Real × previsto", icon: BarChart3, area: "finance" },
      { to: "/eficiencia-unidades", label: "Eficiência por unidade", icon: Gauge, area: "finance" },
      { to: "/eficiencia-caixa", label: "Eficiência do caixa", icon: Clock, area: "finance" },
      { to: "/planejamento-despesas", label: "Planejamento de despesas", icon: Receipt, area: "finance" },
      { to: "/planejamento-metas", label: "Planejamento de metas", icon: Target, area: "goals" },
      { to: "/fluxo-de-caixa", label: "Fluxo de caixa", icon: DollarSign, area: "finance" },
      { to: "/caixa-mensal", label: "Caixa mensal", icon: BarChart3, area: "finance" },
      { to: "/historico-de-caixa", label: "Histórico de caixa", icon: History, area: "finance" },
      { to: "/cobrancas-em-aberto", label: "Cobranças em aberto", icon: Receipt, area: "finance" },
      { to: "/despesas", label: "Despesas por mês", icon: Receipt, area: "finance" },
      { to: "/clientes-por-unidade", label: "Clientes por unidade", icon: Users, area: "finance" },
      { to: "/alertas", label: "Alertas de metas e despesas", icon: BellRing, area: "finance" },
      { to: "/pagamentos", label: "Cobranças & Pagamentos", icon: CreditCard, area: "finance" },
      { to: "/contas-a-pagar", label: "Contas a pagar", icon: Receipt, area: "finance" },
      { to: "/metas", label: "Metas por unidade", icon: Gauge, area: "goals" },
    ],
  },
  {
    group: "Operações",
    items: [
      { to: "/projetos", label: "Projetos", icon: FolderKanban, area: "ops" },
      { to: "/tarefas", label: "Tarefas", icon: ListTodo, area: "ops" },
      { to: "/desempenho", label: "Desempenho por unidade", icon: Target, area: "ops" },
      { to: "/chamados", label: "Chamados", icon: LifeBuoy, area: "ops" },
      { to: "/briefings", label: "Briefings", icon: FileEdit, area: "ops" },
      { to: "/entregaveis", label: "Entregáveis", icon: Package, area: "ops" },
      { to: "/horas", label: "Horas", icon: Clock, area: "ops" },
      { to: "/qualidade", label: "Controle de qualidade", icon: BadgeCheck, area: "ops" },
      { to: "/riscos", label: "Riscos & Oportunidades", icon: AlertTriangle, area: "ops" },
    ],
  },
  {
    group: "Cliente & Governança",
    items: [
      { to: "/clientes", label: "Gestão de Clientes", icon: UserCheck, area: "clients" },
      { to: "/clientes-internos", label: "Clientes internos & acesso", icon: KeyRound, area: "clients" },
      { to: "/equipe", label: "Usuários & Perfis", icon: Users, area: "team" },
      { to: "/permissoes", label: "Permissões por usuário", icon: KeyRound, area: "team" },
      { to: "/auditoria", label: "Logs de Auditoria", icon: History, area: "audit" },
    ],
  },
];

function Shell() {
  const o = useOrg();
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  if (o.loading) return <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Validando sessão segura…</div>;
  if (!o.org) return <Onboarding onSignOut={signOut} />;

  const visible = (i: NavItem) => (i.staffOnly ? !o.isClient : i.area ? o.can(i.area) : true);
  const currentItem = NAV.flatMap(group => group.items).find(item => item.to === path);
  const pageAllowed = !currentItem || visible(currentItem);

  return (
    <div className="flex min-h-screen bg-background">
      {open && <div className="fixed inset-0 z-30 bg-background/70 md:hidden" onClick={() => setOpen(false)} />}
      <aside className={`${open ? "fixed inset-y-0 left-0 z-40 flex" : "hidden"} w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar p-4 md:sticky md:top-0 md:flex md:h-screen`}>
        <div className="mb-6 px-1"><Logo /></div>
        <nav className="flex-1 space-y-1 overflow-y-auto" onClick={() => setOpen(false)}>
          {NAV.map((g) => {
            const items = g.items.filter(visible);
            if (!items.length) return null;
            return (
              <div key={g.group} className="pb-2">
                {g.group && <p className="px-3 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-wider text-primary">{g.group}</p>}
                {items.map((i) => {
                  const active = path === i.to;
                  return (
                    <Link
                      key={i.to}
                      to={i.to}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground hover:bg-sidebar-accent/60"}`}
                    >
                      <i.icon className={`size-4 ${active ? "text-primary" : ""}`} />
                      {i.label}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>
        <div className="mt-4 rounded-lg border border-sidebar-border p-3 text-xs">
          <p className="truncate font-medium">{o.fullName}</p>
          <p className="font-mono text-primary">{o.role}</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b bg-background/80 px-4 py-3 backdrop-blur md:px-8">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu">
              {open ? <X /> : <Menu />}
            </Button>
            <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-xs">
              <Building2 className="size-4 text-primary" />
              <span className="text-muted-foreground">Organização:</span>
              {o.orgs.length > 1 ? (
                <select value={o.org.id} onChange={(e) => { o.setOrgId(e.target.value); qc.invalidateQueries(); }} className="bg-transparent font-semibold focus:outline-none">
                  {o.orgs.map((x) => <option key={x.id} value={x.id} className="bg-popover">{x.name}</option>)}
                </select>
              ) : (
                <span className="font-semibold">{o.org.name}</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <BarChart3 className="hidden size-4 text-muted-foreground sm:block" />
            <span className="hidden text-xs text-muted-foreground sm:inline">{o.email}</span>
            <Button variant="ghost" size="icon" onClick={signOut} aria-label="Sair" title="Sair"><LogOut className="text-destructive" /></Button>
          </div>
        </header>
        <main className="flex-1 px-4 py-6 md:px-8 md:py-8">{pageAllowed ? <Outlet /> : <p role="alert">Sem permissão para acessar esta página na unidade selecionada.</p>}</main>
      </div>
    </div>
  );
}

function Onboarding({ onSignOut }: { onSignOut: () => void }) {
  const o = useOrg();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { data, error } = await supabase.rpc("create_organization", { _name: name });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    o.setOrgId(data as string);
    o.refetch();
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-background bg-hero px-4">
      <form onSubmit={create} className="w-full max-w-md space-y-5 rounded-2xl border bg-card/80 p-8">
        <Logo />
        <h1 className="text-2xl font-bold">Bem-vindo(a)!</h1>
        <p className="text-sm text-muted-foreground">
          Sua conta ainda não faz parte de nenhuma organização. Peça um convite ao administrador da sua agência, ou crie a sua agora.
        </p>
        <Input placeholder="Nome da sua agência" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} />
        <Button type="submit" variant="brand" className="w-full" disabled={busy}>Criar organização</Button>
        <button type="button" onClick={onSignOut} className="w-full text-center text-sm text-muted-foreground hover:underline">Sair</button>
      </form>
    </div>
  );
}
