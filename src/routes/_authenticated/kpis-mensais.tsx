import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, StatCard } from "@/components/ner/PageHeader";
import { MonthlyFilters } from "@/components/ner/MonthlyFilters";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useUnitReport } from "@/lib/unit-report-query";
import { monthlyPnl } from "@/lib/unit-report";
import { pct } from "@/lib/ops";
import { brl } from "@/lib/format";
import { ProjectGoalProgress } from "@/components/ner/ProjectGoalProgress";

export const Route = createFileRoute("/_authenticated/kpis-mensais")({
  head: () => ({ meta: [{ title: "KPIs mensais — NER AGENCY OS" }, { name: "description", content: "Receita, custos pagos, lucro de caixa e desvio frente às metas mensais por unidade." }, { property: "og:title", content: "KPIs mensais — NER AGENCY OS" }, { property: "og:description", content: "Indicadores financeiros mensais das unidades, atualizados com os lançamentos." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});
function Page() {
  const q = useUnitReport();
  const [month, setMonth] = useState(new Date().toISOString().slice(0,7));
  const [unit, setUnit] = useState("all");
  const units = q.units.filter(u => unit === "all" || unit === u.id);
  const row = monthlyPnl(month.slice(0,4), units, q.data.payments, q.data.payable_payments, q.data.goals).find(r => r.month === month);
  const reports = row?.comparisons ?? [];
  if (!q.units.length) return <p>Seu perfil não tem acesso aos indicadores financeiros.</p>;
  return <div>
    <PageHeader title="KPIs mensais" subtitle="Receita e custos pagos · Lucro em regime de caixa" actions={<MonthlyFilters month={month} onMonth={setMonth} unit={unit} onUnit={setUnit} units={q.units}/>}/>
    {q.isError ? <p role="alert">Não foi possível carregar os indicadores.</p> : q.isLoading ? <p role="status">Carregando indicadores…</p> : <>
      <div className="grid gap-4 sm:grid-cols-3"><StatCard label="Receita recebida" value={brl(row?.total ?? 0)} tone="success"/><StatCard label="Custos pagos" value={brl(row?.paid ?? 0)} tone="warning"/><StatCard label="Lucro de caixa" value={brl(row?.result ?? 0)} tone={(row?.result ?? 0) >= 0 ? "success" : "destructive"}/></div>
      <section className="mt-8"><h2 className="mb-4 text-lg font-semibold">Comparativo por unidade · {month}</h2><Table><TableHeader><TableRow>{["Unidade","Receita","Custos pagos","Lucro de caixa","Meta de receita","Desvio R$","Desvio %"].map(h => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>{reports.map(r => <TableRow key={r.id}><TableCell className="min-w-40">{r.name}</TableCell><TableCell className="whitespace-nowrap font-mono">{brl(r.revenue)}</TableCell><TableCell className="whitespace-nowrap font-mono">{brl(r.paid)}</TableCell><TableCell className={`whitespace-nowrap font-mono ${r.result >= 0 ? "text-success" : "text-destructive"}`}>{brl(r.result)}</TableCell><TableCell className="whitespace-nowrap font-mono">{r.target === null ? "Sem meta" : brl(r.target)}</TableCell><TableCell className={`whitespace-nowrap font-mono ${r.deviation === null ? "text-muted-foreground" : r.deviation >= 0 ? "text-success" : "text-destructive"}`}>{r.deviation === null ? "—" : `${r.deviation > 0 ? "+" : ""}${brl(r.deviation)}`}</TableCell><TableCell className="whitespace-nowrap font-mono">{r.deviationPct === null ? "—" : `${r.deviationPct > 0 ? "+" : ""}${r.deviationPct.toLocaleString("pt-BR")}%`}</TableCell></TableRow>)}</TableBody></Table></section>
      <section className="mt-8"><h2 className="mb-4 text-lg font-semibold">Progresso da receita</h2><div className="grid gap-4 md:grid-cols-2">{reports.map(r => <article key={r.id} className="min-w-0 rounded-lg border bg-card p-5"><h3 className="font-semibold">{r.name}</h3><p className="mt-3 font-mono text-xl text-success">{brl(r.revenue)}</p><p className="my-2 text-sm text-muted-foreground">{r.target === null ? "Sem meta definida" : `Meta ${brl(r.target)} · ${pct(r.revenue,r.target)}%`}</p><Progress aria-label={`Meta de receita ${r.name}`} value={pct(r.revenue,r.target ?? 0)}/></article>)}</div></section>
      <ProjectGoalProgress data={q.data} month={month} unitIds={units.map(u => u.id)}/>
      <div className="mt-6 flex flex-wrap gap-2"><Button asChild variant="outline"><Link to="/receita">Histórico e gráficos</Link></Button><Button asChild variant="outline"><Link to="/lancamentos">Lançamentos</Link></Button></div>
    </>}
  </div>;
}