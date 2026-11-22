import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, StatCard, StatusBadge } from "@/components/ner/PageHeader";
import { MonthlyFilters } from "@/components/ner/MonthlyFilters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useUnitReport } from "@/lib/unit-report-query";
import { unitPerformance } from "@/lib/performance";
import { isHotLead, isLate, pct } from "@/lib/ops";
import { dateBR } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/desempenho")({
  head: () => ({ meta: [{ title: "Tarefas e leads por unidade — NER AGENCY OS" }, { name: "description", content: "Metas e progresso de tarefas mensais e leads quentes por unidade." }, { property: "og:title", content: "Desempenho por unidade — NER AGENCY OS" }, { property: "og:description", content: "Acompanhe tarefas, leads e metas das unidades em tempo real." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});
function Page() {
  const q = useUnitReport(false,true);
  const [month,setMonth] = useState(new Date().toISOString().slice(0,7));
  const [unit,setUnit] = useState("all");
  const [search,setSearch] = useState("");
  const reports = q.units.filter(u => unit === "all" || u.id === unit).map(u => ({ unit:u, ...unitPerformance(u.id,month,q.data.leads,q.data.tasks), goal:q.data.goals.find(g => g.organization_id === u.id && g.month === month) }));
  if (!q.units.length) return <p>Seu perfil não tem acesso ao desempenho das unidades.</p>;
  const matches = (text: string) => text.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR"));
  return <div>
    <PageHeader title="Tarefas & leads por unidade" subtitle="Tarefas com prazo ou conclusão no mês · Leads quentes atuais" actions={<MonthlyFilters month={month} onMonth={setMonth} unit={unit} onUnit={setUnit} units={q.units}/>}/>
    {q.isError ? <p role="alert">Não foi possível carregar o desempenho.</p> : q.isLoading ? <p role="status">Carregando desempenho…</p> : <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Novos leads no mês" value={String(reports.reduce((s,r) => s+r.newLeads,0))}/><StatCard label="Leads quentes atuais" value={String(reports.reduce((s,r) => s+r.hotLeads,0))} tone="warning"/><StatCard label="Tarefas concluídas no mês" value={String(reports.reduce((s,r) => s+r.tasksDone,0))} tone="success"/><StatCard label="Tarefas do mês atrasadas" value={String(reports.reduce((s,r) => s+r.lateTasks,0))} tone="destructive"/></div>
      <Input className="mt-6 w-80 max-w-full" aria-label="Buscar tarefa ou lead" placeholder="Buscar tarefa, lead ou responsável" value={search} onChange={e => setSearch(e.target.value)}/>
      {reports.map(r => <section className="mt-8 border-t pt-6" key={r.unit.id} aria-label={r.unit.name}><h2 className="mb-4 text-xl font-semibold">{r.unit.name}</h2><div className="grid gap-6 sm:grid-cols-2">{[{label:"Leads quentes atuais",value:r.hotLeads,target:r.goal?.hot_leads_target ?? 0},{label:"Tarefas concluídas no mês",value:r.tasksDone,target:r.goal?.tasks_done_target ?? 0}].map(k => <div key={k.label}><p className="text-sm text-muted-foreground">{k.label}</p><p className="my-2 font-mono text-xl">{k.value} <span className="text-sm text-muted-foreground">{k.target > 0 ? `/ ${k.target} · ${pct(k.value,k.target)}%` : "· Sem meta"}</span></p><Progress aria-label={`${k.label} ${r.unit.name}`} value={pct(k.value,k.target)}/></div>)}</div>
        <Tabs defaultValue="tasks" className="mt-6"><TabsList><TabsTrigger value="tasks">Tarefas ({r.tasks.length})</TabsTrigger><TabsTrigger value="leads">Leads ({r.leads.length})</TabsTrigger></TabsList><TabsContent value="tasks"><Table><TableHeader><TableRow>{["Tarefa","Responsável","Prazo","Conclusão","Status"].map(h => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>{r.tasks.filter(t => matches(`${t.title} ${t.responsible ?? ""}`)).map(t => <TableRow key={t.id}><TableCell className="min-w-48">{t.title}</TableCell><TableCell>{t.responsible ?? "—"}</TableCell><TableCell className={`whitespace-nowrap ${isLate(t.status,t.due_date) ? "text-destructive" : ""}`}>{dateBR(t.due_date)}</TableCell><TableCell className="whitespace-nowrap">{dateBR(t.completed_at)}</TableCell><TableCell><StatusBadge value={t.status}/></TableCell></TableRow>)}{!r.tasks.filter(t => matches(`${t.title} ${t.responsible ?? ""}`)).length && <TableRow><TableCell colSpan={5} className="py-6 text-muted-foreground">Nenhuma tarefa neste período ou filtro.</TableCell></TableRow>}</TableBody></Table></TabsContent><TabsContent value="leads"><Table><TableHeader><TableRow>{["Lead","Empresa","Criado em","Status","Qualificação"].map(h => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>{r.leads.filter(l => matches(`${l.name} ${l.company ?? ""}`)).map(l => <TableRow key={l.id}><TableCell className="min-w-40">{l.name}</TableCell><TableCell>{l.company ?? "—"}</TableCell><TableCell className="whitespace-nowrap">{dateBR(l.created_at)}</TableCell><TableCell><StatusBadge value={l.status}/></TableCell><TableCell className={isHotLead(l) ? "text-warning" : "text-muted-foreground"}>{isHotLead(l) ? "Quente" : "—"}</TableCell></TableRow>)}{!r.leads.filter(l => matches(`${l.name} ${l.company ?? ""}`)).length && <TableRow><TableCell colSpan={5} className="py-6 text-muted-foreground">Nenhum lead neste filtro.</TableCell></TableRow>}</TableBody></Table></TabsContent></Tabs>
      </section>)}
      <div className="mt-6 flex flex-wrap gap-2"><Button asChild variant="outline"><Link to="/tarefas">Gerenciar tarefas</Link></Button><Button asChild variant="outline"><Link to="/crm">CRM & Leads</Link></Button><Button asChild variant="outline"><Link to="/metas">Metas por unidade</Link></Button></div>
    </>}
  </div>;
}