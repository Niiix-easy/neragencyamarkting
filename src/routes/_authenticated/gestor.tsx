import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, StatCard, StatusBadge } from "@/components/ner/PageHeader";
import { GoalCards } from "@/components/ner/GoalCards";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useUnitReport } from "@/lib/unit-report-query";
import { unitReport } from "@/lib/unit-report";
import { brl, dateBR } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/gestor")({
  head: () => ({ meta: [{ title: "Painel do gestor — NER AGENCY OS" }, { name: "description", content: "Gestão consolidada das unidades, metas, resultado financeiro e projetos." }, { property: "og:title", content: "Painel do gestor — NER AGENCY OS" }, { property: "og:description", content: "Acompanhe metas e saldos das unidades em um único painel." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});
function Page() {
  const q = useUnitReport(true);
  const [month, setMonth] = useState(new Date().toISOString().slice(0,7));
  const reports = q.units.map(u => ({ unit: u, ...unitReport(u.id, month, q.data) }));
  if (!q.units.length) return <p>Este painel está disponível aos administradores das unidades.</p>;
  return <div>
    <PageHeader title="Painel do gestor" subtitle="Todas as unidades sob sua gestão" actions={<div className="flex flex-wrap gap-2"><Input aria-label="Mês das metas" type="month" value={month} onChange={e => { if(e.target.value) setMonth(e.target.value); }} className="w-40"/><Button asChild variant="outline"><Link to="/receita">Receita mensal</Link></Button></div>}/>
    {q.isError ? <p role="alert">Não foi possível carregar as unidades.</p> : q.isLoading ? <p role="status">Carregando painel…</p> : <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Unidades" value={String(reports.length)}/><StatCard label="Receita do mês" value={brl(reports.reduce((s,r) => s+r.kpis.revenue,0))} tone="success"/><StatCard label="P&L acumulado" value={brl(reports.reduce((s,r) => s+r.finance.result,0))}/><StatCard label="Projetos em aberto" value={String(reports.reduce((s,r) => s+r.projects.length,0))} tone="warning"/></div>
      {reports.map(r => <section key={r.unit.id} className="mt-10 border-t pt-6">
        <h2 className="mb-4 text-xl font-semibold">{r.unit.name}</h2>
        <GoalCards {...r.kpis} revenueTarget={Number(r.goal?.revenue_target ?? 0)} hotLeadsTarget={r.goal?.hot_leads_target ?? 0} tasksDoneTarget={r.goal?.tasks_done_target ?? 0}/>
        <h3 className="mb-3 mt-6 font-semibold">P&L acumulado</h3><dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[{ label:"Recebido", value:r.finance.received },{label:"A receber",value:r.finance.toReceive},{label:"A pagar",value:r.finance.toPay},{label:"Resultado realizado",value:r.finance.result}].map(v => <div key={v.label}><dt className="text-xs text-muted-foreground">{v.label}</dt><dd className="mt-1 break-words font-mono text-lg">{brl(v.value)}</dd></div>)}</dl>
        <h3 className="mb-3 mt-6 font-semibold">Projetos em aberto</h3><Table><TableHeader><TableRow>{["Projeto","Prazo","Status","Orçamento","Custo de horas","Saldo"].map(h => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>{r.projects.length ? r.projects.map(p => <TableRow key={p.id}><TableCell className="min-w-48">{p.name}</TableCell><TableCell className="whitespace-nowrap">{dateBR(p.due_date)}</TableCell><TableCell><StatusBadge value={p.status}/></TableCell><TableCell className="whitespace-nowrap font-mono">{brl(Number(p.budget))}</TableCell><TableCell className="whitespace-nowrap font-mono">{brl(p.cost)}</TableCell><TableCell className={`whitespace-nowrap font-mono ${p.balance >= 0 ? "text-success" : "text-destructive"}`}>{brl(p.balance)}</TableCell></TableRow>) : <TableRow><TableCell colSpan={6} className="text-muted-foreground">Nenhum projeto em aberto.</TableCell></TableRow>}</TableBody></Table>
      </section>)}
    </>}
  </div>;
}