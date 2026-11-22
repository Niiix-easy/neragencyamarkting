import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Bar, ComposedChart, Line, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader, StatCard } from "@/components/ner/PageHeader";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useUnitReport } from "@/lib/unit-report-query";
import { monthlyRevenue } from "@/lib/unit-report";
import { brl } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/receita")({
  head: () => ({ meta: [{ title: "Receita mensal — NER AGENCY OS" }, { name: "description", content: "Histórico de receita recebida por mês e unidade." }, { property: "og:title", content: "Receita mensal — NER AGENCY OS" }, { property: "og:description", content: "Compare a receita da Matriz e das filiais ao longo do ano." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});
function Page() {
  const q = useUnitReport();
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [unit, setUnit] = useState("all");
  const years = [...new Set([String(new Date().getFullYear()), ...q.data.payments.map(p => p.paid_at.slice(0, 4)), ...q.data.goals.map(g => g.month.slice(0,4))])].sort().reverse();
  const units = q.units.filter(u => unit === "all" || u.id === unit);
  const rows = monthlyRevenue(year, units, q.data.payments, q.data.goals);
  const total = rows.reduce((s,r) => s+r.total, 0);
  const best = rows.reduce((a,b) => a.total >= b.total ? a : b);
  if (!q.units.length) return <p>Seu perfil não tem acesso à receita das unidades.</p>;
  return <div>
    <PageHeader title="Receita por mês" subtitle="Receita recebida · Matriz e filiais" actions={<div className="flex flex-wrap gap-2">
      <Select value={year} onValueChange={setYear}><SelectTrigger aria-label="Ano" className="w-28"><SelectValue /></SelectTrigger><SelectContent>{years.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent></Select>
      <Select value={unit} onValueChange={setUnit}><SelectTrigger aria-label="Unidade da receita" className="w-56"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Todas as unidades</SelectItem>{q.units.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent></Select>
    </div>} />
    {q.isError ? <p role="alert">Não foi possível carregar a receita.</p> : q.isLoading ? <p role="status">Carregando receita…</p> : <>
      <div className="grid gap-4 sm:grid-cols-3"><StatCard label="Receita no ano" value={brl(total)} tone="success"/><StatCard label="Média mensal" value={brl(total / 12)}/><StatCard label="Melhor mês" value={total ? best.label : "—"} hint={brl(best.total)} tone="warning"/></div>
      <section className="mt-8"><h2 className="mb-4 text-lg font-semibold">Receita e metas mensais</h2><div className="h-96 min-w-0" aria-label="Gráfico de receita mensal"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={rows.map(r => ({ ...r, ...r.values, ...r.targets }))}><CartesianGrid stroke="var(--border)" vertical={false}/><XAxis dataKey="label" stroke="var(--muted-foreground)"/><YAxis stroke="var(--muted-foreground)" tickFormatter={v => `${Number(v)/1000}k`}/><Tooltip formatter={v => brl(Number(v))} contentStyle={{ background: "var(--popover)", borderColor: "var(--border)", color: "var(--foreground)" }}/><Legend/>{units.map((u,i) => <Bar key={`revenue-${u.id}`} dataKey={u.id} name={`${u.name} · Receita`} fill={`var(--chart-${i % 5 + 1})`} radius={[3,3,0,0]} isAnimationActive={false}/>)}{units.map((u,i) => <Line key={`goal-${u.id}`} dataKey={`target_${u.id}`} name={`${u.name} · Meta`} stroke={`var(--chart-${i % 5 + 1})`} strokeDasharray="5 4" strokeWidth={2} connectNulls={false} isAnimationActive={false}/>)}</ComposedChart></ResponsiveContainer></div></section>
      <section className="mt-8"><h2 className="mb-4 text-lg font-semibold">Histórico · {year}</h2><Table><TableHeader><TableRow><TableHead>Mês</TableHead>{units.map(u => <TableHead key={u.id}>{u.name}</TableHead>)}<TableHead>Total recebido</TableHead></TableRow></TableHeader><TableBody>{rows.map(r => <TableRow key={r.month}><TableCell className="capitalize">{r.label} / {year}</TableCell>{units.map(u => <TableCell key={u.id} className="whitespace-nowrap font-mono">{brl(r.values[u.id] ?? 0)}</TableCell>)}<TableCell className="whitespace-nowrap font-mono text-success">{brl(r.total)}</TableCell></TableRow>)}</TableBody></Table></section>
      <section className="mt-8"><h2 className="mb-4 text-lg font-semibold">Desvio por unidade · {year}</h2><Table><TableHeader><TableRow>{["Mês", "Unidade", "Receita recebida", "Meta", "Desvio (R$)", "Desvio (%)"].map(h => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>{rows.flatMap(r => r.comparisons.map(c => <TableRow key={`${r.month}-${c.id}`}><TableCell className="whitespace-nowrap capitalize">{r.label} / {year}</TableCell><TableCell className="min-w-40">{c.name}</TableCell><TableCell className="whitespace-nowrap font-mono">{brl(c.revenue)}</TableCell><TableCell className="whitespace-nowrap font-mono">{c.target === null ? "Sem meta" : brl(c.target)}</TableCell><TableCell className={`whitespace-nowrap font-mono ${c.deviation === null ? "text-muted-foreground" : c.deviation >= 0 ? "text-success" : "text-destructive"}`}>{c.deviation === null ? "—" : `${c.deviation > 0 ? "+" : ""}${brl(c.deviation)}`}</TableCell><TableCell className="whitespace-nowrap font-mono">{c.deviationPct === null ? "—" : `${c.deviationPct > 0 ? "+" : ""}${c.deviationPct.toLocaleString("pt-BR")}%`}</TableCell></TableRow>))}</TableBody></Table></section>
    </>}
  </div>;
}