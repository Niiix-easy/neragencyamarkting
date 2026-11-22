import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PageHeader, StatusBadge } from "@/components/ner/PageHeader";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useUnitReport } from "@/lib/unit-report-query";
import { projectDelivery } from "@/lib/project-delivery";
import { monthKpis } from "@/lib/ops";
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
  const clients = useQuery({ queryKey: ["unit-clients", ...ids], enabled: ids.length > 0, refetchInterval: 15000, queryFn: async () => { const { data, error } = await supabase.from("clients").select("*").in("organization_id", ids).order("name"); if (error) throw error; return data as Row<"clients">[]; } });
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const names = Object.fromEntries(q.units.map(u => [u.id, u.name]));
  if (!q.units.length) return <p>Seu perfil não tem acesso aos clientes por unidade.</p>;
  const recById = Object.fromEntries(q.data.receivables.map(r => [r.id, r]));
  const list = (clients.data ?? []).filter(c => (unit === "all" || c.organization_id === unit) && c.name.toLowerCase().includes(search.toLowerCase()));
  return <div>
    <PageHeader title="Clientes por unidade" subtitle="Projetos, meta da unidade e histórico de receitas de cada cliente" actions={<div className="flex flex-wrap gap-2"><Input aria-label="Mês" type="month" className="w-40" value={month} onChange={e => setMonth(e.target.value)}/><Input aria-label="Buscar cliente" placeholder="Buscar cliente" className="w-44" value={search} onChange={e => setSearch(e.target.value)}/><Select value={unit} onValueChange={setUnit}><SelectTrigger aria-label="Unidade" className="w-44"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">Todas as unidades</SelectItem>{q.units.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent></Select></div>}/>
    {q.isError || clients.isError ? <p role="alert">Não foi possível carregar os clientes.</p> : q.isLoading || clients.isLoading ? <p role="status">Carregando clientes…</p> : list.length === 0 ? <p className="text-muted-foreground">Nenhum cliente encontrado.</p> :
    <div className="grid gap-4 lg:grid-cols-2">{list.map(c => {
      const pays = q.data.payments.filter(p => recById[p.receivable_id]?.client_id === c.id);
      const total = pays.reduce((s, p) => s + Number(p.amount), 0);
      const monthRev = pays.filter(p => p.paid_at.startsWith(month)).reduce((s, p) => s + Number(p.amount), 0);
      const openAmt = q.data.receivables.filter(r => r.client_id === c.id).reduce((s, r) => s + Math.max(0, Number(r.amount) - Number(r.paid_amount)), 0);
      const projects = q.data.projects.filter(p => p.client_id === c.id);
      const goal = q.data.goals.find(g => g.organization_id === c.organization_id && g.month === month);
      const unitKpis = monthKpis(month, q.data.payments.filter(p => p.organization_id === c.organization_id), q.data.leads.filter(l => l.organization_id === c.organization_id), q.data.tasks.filter(t => t.organization_id === c.organization_id));
      const byMonth = Object.entries(pays.reduce<Record<string, number>>((a, p) => { const m = p.paid_at.slice(0, 7); a[m] = (a[m] ?? 0) + Number(p.amount); return a; }, {})).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 6);
      return <article key={c.id} className="min-w-0 rounded-lg border bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-semibold">{c.name}</h2><p className="text-sm text-muted-foreground">{names[c.organization_id]}{c.segment ? ` · ${c.segment}` : ""}</p></div><StatusBadge value={c.status}/></div>
        <div className="mt-4 grid grid-cols-3 gap-2"><div><p className="text-xs text-muted-foreground">Recebido total</p><p className="break-words font-mono text-success">{brl(total)}</p></div><div><p className="text-xs text-muted-foreground">Em aberto</p><p className="break-words font-mono text-warning">{brl(openAmt)}</p></div><div><p className="text-xs text-muted-foreground">MRR</p><p className="break-words font-mono">{brl(Number(c.mrr))}</p></div></div>
        <div className="mt-4"><p className="text-sm text-muted-foreground">{goal ? `Contribuição para a meta da unidade em ${month}: ${brl(monthRev)} de ${brl(Number(goal.revenue_target))} (${pct(monthRev, Number(goal.revenue_target))}%)` : `Sem meta da unidade para ${month} · recebido no mês ${brl(monthRev)}`}</p><Progress className="mt-2" aria-label={`Meta ${c.name}`} value={goal ? pct(monthRev, Number(goal.revenue_target)) : 0}/></div>
        <div className="mt-4 border-t pt-3"><h3 className="text-sm font-semibold">Metas da unidade · {month}</h3><p className="mt-1 text-sm text-muted-foreground">Receita: {brl(unitKpis.revenue)} / {goal ? brl(Number(goal.revenue_target)) : "—"} · Tarefas: {unitKpis.tasksDone} / {goal?.tasks_done_target ?? "—"}</p><Progress className="mt-2" aria-label={`Tarefas da unidade ${c.name}`} value={goal ? pct(unitKpis.tasksDone, goal.tasks_done_target) : 0}/></div>
        <h3 className="mt-4 text-sm font-semibold">Projetos ({projects.length})</h3>
        <ul className="mt-2 divide-y text-sm">{projects.length ? projects.map(p => { const d = projectDelivery(p, q.data.deliverables); return <li key={p.id} className="py-3"><div className="flex flex-wrap justify-between gap-2"><h4 className="font-medium">{p.name}</h4><StatusBadge value={p.status}/></div><p className="mt-1 text-muted-foreground">Orçamento: <span className="font-mono text-foreground">{brl(Number(p.budget))}</span> · Prazo: {p.due_date?.split("-").reverse().join("/") ?? "—"}</p><Progress className="my-2" aria-label={`Entregas ${p.name}`} value={d.percent}/><p className="text-success">Entregue ({d.delivered.length}): {d.delivered.map(r => r.title).join(" · ") || "Nenhuma entrega concluída"}</p><p className="mt-1 text-warning">Falta ({d.pending.length}): {d.pending.map(r => `${r.title} (${r.status})`).join(" · ") || (d.delivered.length ? "Tudo entregue" : "Sem entregáveis cadastrados")}</p>{d.pending.map(r => <p key={r.id} className="mt-1 text-xs text-muted-foreground">{r.title} · {r.due_date?.split("-").reverse().join("/") ?? "Sem prazo"}</p>)}</li>; }) : <li className="text-muted-foreground">Sem projetos.</li>}</ul>
        <h3 className="mt-4 text-sm font-semibold">Histórico de receitas</h3>
        <ul className="mt-1 space-y-1 text-sm">{byMonth.length ? byMonth.map(([m, v]) => <li key={m} className="flex justify-between"><span>{m.split("-").reverse().join("/")}</span><span className="font-mono">{brl(v)}</span></li>) : <li className="text-muted-foreground">Nenhum recebimento ainda.</li>}</ul>
      </article>; })}</div>}
  </div>;
}
