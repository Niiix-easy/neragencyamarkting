import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from "recharts";
import { PageHeader, StatCard } from "@/components/ner/PageHeader";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useUnitReport } from "@/lib/unit-report-query";
import { cashFlow } from "@/lib/unit-report";
import { brl } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/historico-de-caixa")({
  head: () => ({ meta: [{ title: "Histórico de caixa — NER AGENCY OS" }, { name: "description", content: "Evolução dos saldos mensais realizados por unidade, com entradas, saídas e gráfico histórico." }, { property: "og:title", content: "Histórico de caixa — NER AGENCY OS" }, { property: "og:description", content: "Saldos e variações mensais do caixa por unidade." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});
function Page() {
  const q = useUnitReport();
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [unit, setUnit] = useState("all");
  const today = new Date().toISOString().slice(0, 7);
  const units = q.units.filter(u => unit === "all" || u.id === unit);
  const valid = /^\d{4}$/.test(year);
  const rows = valid ? cashFlow(year, units.map(u => u.id), q.data.payments, q.data.payable_payments).filter(r => r.month <= today) : [];
  const byUnit = units.map(u => ({ unit: u, rows: valid ? cashFlow(year, [u.id], q.data.payments, q.data.payable_payments).filter(r => r.month <= today) : [] }));
  const chart = rows.map(r => ({ month: r.month, label: r.month.slice(5) + "/" + year, total: r.closing, ...Object.fromEntries(byUnit.map(g => [g.unit.id, g.rows.find(a => a.month === r.month)?.closing ?? 0])) }));
  if (!q.units.length) return <p>Seu perfil não tem acesso ao histórico de caixa.</p>;
  return <div>
    <PageHeader title="Histórico de caixa" subtitle="Saldos realizados por mês e unidade" actions={<div className="flex flex-wrap gap-2"><Input aria-label="Ano" className="w-24" inputMode="numeric" value={year} onChange={e => setYear(e.target.value)}/><Select value={unit} onValueChange={setUnit}><SelectTrigger aria-label="Unidade" className="w-44"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">Todas as unidades</SelectItem>{q.units.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent></Select></div>}/>
    {q.isError ? <p role="alert">Não foi possível carregar o histórico.</p> : q.isLoading ? <p role="status">Carregando histórico…</p> : <>
      <div className="grid gap-4 sm:grid-cols-3"><StatCard label="Saldo inicial do ano" value={brl(rows[0]?.opening ?? 0)}/><StatCard label="Variação no período" value={brl(rows.reduce((s, r) => s + r.net, 0))}/><StatCard label="Último saldo realizado" value={brl(rows.at(-1)?.closing ?? 0)} tone={(rows.at(-1)?.closing ?? 0) >= 0 ? "success" : "destructive"}/></div>
      <section className="mt-8"><h2 className="mb-4 text-lg font-semibold">Evolução do saldo em caixa</h2>{rows.length ? <div className="h-80 min-w-0"><ResponsiveContainer width="100%" height="100%"><LineChart data={chart}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/><XAxis dataKey="label" stroke="var(--muted-foreground)"/><YAxis width={75} stroke="var(--muted-foreground)"/><Tooltip formatter={(v: number) => brl(v)} contentStyle={{ background: "var(--card)", border: "1px solid var(--border)" }}/><Legend/><ReferenceLine y={0} stroke="var(--border)"/>{units.map((u, i) => <Line key={u.id} dataKey={u.id} name={u.name} stroke={["var(--primary)", "var(--success)", "var(--warning)"][i % 3]} strokeWidth={2} dot={false}/>)}{units.length > 1 && <Line dataKey="total" name="Consolidado" stroke="var(--foreground)" strokeDasharray="5 4" dot={false}/>}</LineChart></ResponsiveContainer></div> : <p className="text-muted-foreground">Nenhum mês realizado neste ano.</p>}</section>
      <section className="mt-8"><h2 className="mb-4 text-lg font-semibold">Histórico mensal consolidado</h2><Table><TableHeader><TableRow>{["Mês", "Saldo inicial", "Entradas", "Saídas", "Variação", "Saldo final"].map(h => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>{rows.map(r => <TableRow key={r.month}><TableCell>{r.month.slice(5)}/{year}{r.month === today ? " · em andamento" : ""}</TableCell>{[r.opening, r.inflow, r.outflow, r.net, r.closing].map((v, i) => <TableCell key={i} className="whitespace-nowrap font-mono">{brl(v)}</TableCell>)}</TableRow>)}</TableBody></Table></section>
      {byUnit.map(g => <section key={g.unit.id} aria-label={`Histórico ${g.unit.name}`} className="mt-8 border-t pt-5"><h2 className="mb-4 text-lg font-semibold">{g.unit.name}</h2><Table><TableHeader><TableRow>{["Mês", "Entradas", "Saídas", "Variação", "Saldo final"].map(h => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>{g.rows.map(r => <TableRow key={r.month}><TableCell>{r.month.slice(5)}/{year}</TableCell>{[r.inflow, r.outflow, r.net, r.closing].map((v, i) => <TableCell key={i} className="whitespace-nowrap font-mono">{brl(v)}</TableCell>)}</TableRow>)}</TableBody></Table></section>)}
    </>}
  </div>;
}