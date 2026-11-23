import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Bar, ComposedChart, Line, ReferenceLine, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader, StatCard } from "@/components/ner/PageHeader";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useUnitReport } from "@/lib/unit-report-query";
import { cashFlow, monthlyPnl } from "@/lib/unit-report";
import { brl } from "@/lib/format";
import { UnitProjectDelivery } from "@/components/ner/UnitProjectDelivery";
import { ProjectGoalProgress } from "@/components/ner/ProjectGoalProgress";
import { PlannedPerformance } from "@/components/ner/PlannedPerformance";

export const Route = createFileRoute("/_authenticated/receita")({
  head: () => ({ meta: [{ title: "Receita e P&L mensal — NER AGENCY OS" }, { name: "description", content: "Receita recebida, despesas pagas e resultado mensal por unidade, comparados às metas." }, { property: "og:title", content: "Receita e P&L mensal — NER AGENCY OS" }, { property: "og:description", content: "Compare receita, P&L de caixa e desvio frente às metas da Matriz e filiais." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});
function Page() {
  const q = useUnitReport();
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [unit, setUnit] = useState("all");
  const years = [...new Set([String(new Date().getFullYear()), ...q.data.payments.map(p => p.paid_at.slice(0, 4)), ...q.data.goals.map(g => g.month.slice(0,4)), ...q.data.payable_payments.map(p => p.paid_at.slice(0,4))])].sort().reverse();
  const units = q.units.filter(u => unit === "all" || u.id === unit);
  const rows = monthlyPnl(year, units, q.data.payments, q.data.payable_payments, q.data.goals);
  const total = rows.reduce((s,r) => s+r.total, 0);
  const paid = rows.reduce((s, r) => s + r.paid, 0);
  const result = total - paid;
  const flows = Object.fromEntries(units.map(u => [u.id, cashFlow(year, [u.id], q.data.payments, q.data.payable_payments)]));
  const consolidated = cashFlow(year, units.map(u => u.id), q.data.payments, q.data.payable_payments);
  if (!q.units.length) return <p>Seu perfil não tem acesso à receita das unidades.</p>;
  return <div>
    <PageHeader title="Receita & P&L mensal" subtitle="Regime de caixa · Recebimentos e despesas pela data de pagamento" actions={<div className="flex flex-wrap gap-2">
      <Select value={year} onValueChange={setYear}><SelectTrigger aria-label="Ano" className="w-28"><SelectValue /></SelectTrigger><SelectContent>{years.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent></Select>
      <Select value={unit} onValueChange={setUnit}><SelectTrigger aria-label="Unidade da receita" className="w-56"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Todas as unidades</SelectItem>{q.units.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent></Select>
    </div>} />
    {q.isError ? <p role="alert">Não foi possível carregar a receita.</p> : q.isLoading ? <p role="status">Carregando receita…</p> : <>
      <p role="note" className="mb-5 border-l-2 border-warning pl-3 text-sm text-muted-foreground">Base atual inclui lançamentos e metas de teste; dados reais ainda não fornecidos.</p>
      <div className="grid gap-4 sm:grid-cols-3"><StatCard label="Receita no ano" value={brl(total)} tone="success"/><StatCard label="Despesas pagas no ano" value={brl(paid)} tone="warning"/><StatCard label="P&L realizado no ano" value={brl(result)} tone={result >= 0 ? "success" : "destructive"}/></div>
      <section className="mt-8"><h2 className="mb-4 text-lg font-semibold">Receita e metas mensais</h2><div className="h-96 min-w-0" aria-label="Gráfico de receita mensal"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={rows.map(r => ({ ...r, ...r.values, ...r.targets }))}><CartesianGrid stroke="var(--border)" vertical={false}/><XAxis dataKey="label" stroke="var(--muted-foreground)"/><YAxis stroke="var(--muted-foreground)" tickFormatter={v => `${Number(v)/1000}k`}/><Tooltip formatter={v => brl(Number(v))} contentStyle={{ background: "var(--popover)", borderColor: "var(--border)", color: "var(--foreground)" }}/><Legend/>{units.map((u,i) => <Bar key={`revenue-${u.id}`} dataKey={u.id} name={`${u.name} · Receita`} fill={`var(--chart-${i % 5 + 1})`} radius={[3,3,0,0]} isAnimationActive={false}/>)}{units.map((u,i) => <Line key={`goal-${u.id}`} dataKey={`target_${u.id}`} name={`${u.name} · Meta`} stroke={`var(--chart-${i % 5 + 1})`} strokeDasharray="5 4" strokeWidth={2} connectNulls={false} isAnimationActive={false}/>)}</ComposedChart></ResponsiveContainer></div></section>
      <section className="mt-8"><h2 className="mb-4 text-lg font-semibold">P&L realizado por mês</h2><div className="h-80 min-w-0" aria-label="Gráfico de P&L mensal"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={rows.map((r, m) => ({ label: r.label, ...r.results, ...Object.fromEntries(units.map(u => [`cash_${u.id}`, flows[u.id]?.[m]?.closing ?? 0])) }))}><CartesianGrid stroke="var(--border)" vertical={false}/><XAxis dataKey="label" stroke="var(--muted-foreground)"/><YAxis stroke="var(--muted-foreground)" tickFormatter={v => `${Number(v)/1000}k`}/><ReferenceLine y={0} stroke="var(--muted-foreground)"/><Tooltip formatter={v => brl(Number(v))} contentStyle={{ background: "var(--popover)", borderColor: "var(--border)", color: "var(--foreground)" }}/><Legend/>{units.map((u,i) => <Bar key={u.id} dataKey={`result_${u.id}`} name={`${u.name} · Resultado`} fill={`var(--chart-${i % 5 + 1})`} radius={[3,3,0,0]} isAnimationActive={false}/>)}{units.map((u,i) => <Line key={`cash-${u.id}`} dataKey={`cash_${u.id}`} name={`${u.name} · Saldo em caixa`} stroke={`var(--chart-${i % 5 + 1})`} strokeWidth={2} isAnimationActive={false}/>)}</ComposedChart></ResponsiveContainer></div></section>
      <section className="mt-8"><h2 className="mb-4 text-lg font-semibold">P&L consolidado · {year}</h2><Table><TableHeader><TableRow>{["Mês", "Receita recebida", "Despesas pagas", "Resultado", "Saldo em caixa"].map(h => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>{rows.map(r => <TableRow key={r.month}><TableCell className="whitespace-nowrap capitalize">{r.label} / {year}</TableCell><TableCell className="whitespace-nowrap font-mono">{brl(r.total)}</TableCell><TableCell className="whitespace-nowrap font-mono">{brl(r.paid)}</TableCell><TableCell className={`whitespace-nowrap font-mono ${r.result >= 0 ? "text-success" : "text-destructive"}`}>{brl(r.result)}</TableCell><TableCell className="whitespace-nowrap font-mono font-semibold">{brl(consolidated[rows.indexOf(r)]?.closing ?? 0)}</TableCell></TableRow>)}</TableBody></Table></section>
      <section className="mt-8"><h2 className="mb-4 text-lg font-semibold">P&L e desvio da receita por unidade · {year}</h2><Table><TableHeader><TableRow>{["Mês", "Unidade", "Entradas", "Saídas", "Resultado", "Saldo em caixa", "Meta de receita", "Desvio (R$)", "Desvio (%)"].map(h => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>{rows.flatMap(r => r.comparisons.map(c => <TableRow key={`${r.month}-${c.id}`}><TableCell className="whitespace-nowrap capitalize">{r.label} / {year}</TableCell><TableCell className="min-w-40">{c.name}</TableCell><TableCell className="whitespace-nowrap font-mono">{brl(c.revenue)}</TableCell><TableCell className="whitespace-nowrap font-mono">{brl(c.paid)}</TableCell><TableCell className={`whitespace-nowrap font-mono ${c.result >= 0 ? "text-success" : "text-destructive"}`}>{brl(c.result)}</TableCell><TableCell className="whitespace-nowrap font-mono font-semibold">{brl(flows[c.id]?.[rows.indexOf(r)]?.closing ?? 0)}</TableCell><TableCell className="whitespace-nowrap font-mono">{c.target === null ? "Sem meta" : brl(c.target)}</TableCell><TableCell className={`whitespace-nowrap font-mono ${c.deviation === null ? "text-muted-foreground" : c.deviation >= 0 ? "text-success" : "text-destructive"}`}>{c.deviation === null ? "—" : `${c.deviation > 0 ? "+" : ""}${brl(c.deviation)}`}</TableCell><TableCell className="whitespace-nowrap font-mono">{c.deviationPct === null ? "—" : `${c.deviationPct > 0 ? "+" : ""}${c.deviationPct.toLocaleString("pt-BR")}%`}</TableCell></TableRow>))}</TableBody></Table></section>
      <PlannedPerformance data={q.data} units={units} month={`${year}-${new Date().toISOString().slice(5, 7)}`} annual/>
      <UnitProjectDelivery data={q.data} units={units}/>
      <ProjectGoalProgress data={q.data} month={`${year}-${new Date().toISOString().slice(5, 7)}`} unitIds={units.map(u => u.id)}/>
    </>}
  </div>;
}