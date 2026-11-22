import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PageHeader, StatCard, StatusBadge } from "@/components/ner/PageHeader";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useUnitReport } from "@/lib/unit-report-query";
import { pct } from "@/lib/ops";
import { brl } from "@/lib/format";
import type { Row } from "@/lib/db";

export const Route = createFileRoute("/_authenticated/clientes-por-unidade")({
  head: () => ({ meta: [{ title: "Clientes por unidade — NER AGENCY OS" }, { name: "description", content: "Cada cliente da unidade com projetos, metas e histórico de receitas recebidas." }, { property: "og:title", content: "Clientes por unidade — NER AGENCY OS" }, { property: "og:description", content: "Acompanhe cada cliente de ponta a ponta." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});
function Page() {
  const q = useUnitReport();
  const [unit, setUnit] = useState("all");
  const [search, setSearch] = useState("");
  const ids = q.units.map(u => u.id).sort();
  const clients = useQuery({ queryKey: ["unit-clients", ...ids], enabled: ids.length > 0, queryFn: async () => { const { data, error } = await supabase.from("clients").select("*").in("organization_id", ids).order("name"); if (error) throw error; return data as Row<"clients">[]; } });
  const month = new Date().toISOString().slice(0, 7);
  const names = Object.fromEntries(q.units.map(u => [u.id, u.name]));
  if (!q.units.length) return <p>Seu perfil não tem acesso aos clientes por unidade.</p>;
  const recById = Object.fromEntries(q.data.receivables.map(r => [r.id, r]));
  const list = (clients.data ?? []).filter(c => (unit === "all" || c.organization_id === unit) && c.name.toLowerCase().includes(search.toLowerCase()));
  return <div>
    <PageHeader title="Clientes por unidade" subtitle="Projetos, meta da unidade e histórico de receitas de cada cliente" actions={<div className="flex flex-wrap gap-2"><Input aria-label="Buscar cliente" placeholder="Buscar cliente" className="w-44" value={search} onChange={e => setSearch(e.target.value)}/><Select value={unit} onValueChange={setUnit}><SelectTrigger aria-label="Unidade" className="w-44"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">Todas as unidades</SelectItem>{q.units.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent></Select></div>}/>
    {q.isError || clients.isError ? <p role="alert">Não foi possível carregar os clientes.</p> : q.isLoading || clients.isLoading ? <p role="status">Carregando clientes…</p> : list.length === 0 ? <p className="text-muted-foreground">Nenhum cliente encontrado.</p> :
    <div className="grid gap-4 lg:grid-cols-2">{list.map(c => {
      const pays = q.data.payments.filter(p => recById[p.receivable_id]?.client_id === c.id);
      const total = pays.reduce((s, p) => s + Number(p.amount), 0);
      const monthRev = pays.filter(p => p.paid_at.startsWith(month)).reduce((s, p) => s + Number(p.amount), 0);
      const openAmt = q.data.receivables.filter(r => r.client_id === c.id).reduce((s, r) => s + Math.max(0, Number(r.amount) - Number(r.paid_amount)), 0);
      const projects = q.data.projects.filter(p => p.client_id === c.id);
      const goal = q.data.goals.find(g => g.organization_id === c.organization_id && g.month === month);
      const byMonth = Object.entries(pays.reduce<Record<string, number>>((a, p) => { const m = p.paid_at.slice(0, 7); a[m] = (a[m] ?? 0) + Number(p.amount); return a; }, {})).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 6);
      return <article key={c.id} className="min-w-0 rounded-lg border bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-semibold">{c.name}</h2><p className="text-sm text-muted-foreground">{names[c.organization_id]}{c.segment ? ` · ${c.segment}` : ""}</p></div><StatusBadge status={c.status}/></div>
        <div className="mt-4 grid grid-cols-3 gap-2"><StatCard label="Recebido total" value={brl(total)} tone="success"/><StatCard label="Em aberto" value={brl(openAmt)} tone="warning"/><StatCard label="MRR" value={brl(Number(c.mrr))}/></div>
        <div className="mt-4"><p className="text-sm text-muted-foreground">{goal ? `Contribuição para a meta da unidade em ${month}: ${brl(monthRev)} de ${brl(Number(goal.revenue_target))} (${pct(monthRev, Number(goal.revenue_target))}%)` : `Sem meta da unidade para ${month} · recebido no mês ${brl(monthRev)}`}</p><Progress className="mt-2" aria-label={`Meta ${c.name}`} value={goal ? pct(monthRev, Number(goal.revenue_target)) : 0}/></div>
        <h3 className="mt-4 text-sm font-semibold">Projetos ({projects.length})</h3>
        <ul className="mt-1 space-y-1 text-sm">{projects.length ? projects.map(p => <li key={p.id} className="flex justify-between gap-2"><span className="truncate">{p.name}</span><span className="whitespace-nowrap text-muted-foreground">{p.status} · {brl(Number(p.budget))}</span></li>) : <li className="text-muted-foreground">Sem projetos.</li>}</ul>
        <h3 className="mt-4 text-sm font-semibold">Histórico de receitas</h3>
        <ul className="mt-1 space-y-1 text-sm">{byMonth.length ? byMonth.map(([m, v]) => <li key={m} className="flex justify-between"><span>{m.split("-").reverse().join("/")}</span><span className="font-mono">{brl(v)}</span></li>) : <li className="text-muted-foreground">Nenhum recebimento ainda.</li>}</ul>
      </article>; })}</div>}
  </div>;
}
