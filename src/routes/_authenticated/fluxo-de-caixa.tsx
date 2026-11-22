import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader, StatCard } from "@/components/ner/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useUnitReport } from "@/lib/unit-report-query";
import { cashFlow } from "@/lib/unit-report";
import { brl } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/fluxo-de-caixa")({
  head: () => ({ meta: [{ title: "Fluxo de caixa — NER AGENCY OS" }, { name: "description", content: "Entradas, saídas e saldo em caixa por mês e unidade, atualizados pelos lançamentos." }, { property: "og:title", content: "Fluxo de caixa — NER AGENCY OS" }, { property: "og:description", content: "Acompanhe o dinheiro em caixa mês a mês." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});
const MONTHS = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
function Page() {
  const q = useUnitReport();
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [unit, setUnit] = useState("all");
  if (!q.units.length) return <p>Seu perfil não tem acesso ao fluxo de caixa.</p>;
  const ids = q.units.filter(u => unit === "all" || u.id === unit).map(u => u.id);
  const rows = /^\d{4}$/.test(year) ? cashFlow(year, ids, q.data.payments, q.data.payable_payments) : [];
  const now = new Date().toISOString().slice(0, 7);
  const current = rows.filter(r => r.month <= now).at(-1) ?? rows.at(-1);
  const inflow = rows.reduce((s, r) => s + r.inflow, 0), outflow = rows.reduce((s, r) => s + r.outflow, 0);
  const chart = rows.map((r, i) => ({ name: MONTHS[i], Entradas: r.inflow, Saídas: r.outflow, Saldo: r.closing }));
  return <div>
    <PageHeader title="Fluxo de caixa" subtitle="Entradas e saídas efetivamente pagas · saldo acumulado" actions={<div className="flex flex-wrap gap-2">
      <Input aria-label="Ano" className="w-24" value={year} onChange={e => setYear(e.target.value)} inputMode="numeric"/>
      <Select value={unit} onValueChange={setUnit}><SelectTrigger aria-label="Unidade" className="w-44"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">Todas as unidades</SelectItem>{q.units.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent></Select>
    </div>}/>
    {q.isError ? <p role="alert">Não foi possível carregar o fluxo de caixa.</p> : q.isLoading ? <p role="status">Carregando fluxo de caixa…</p> : <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Saldo em caixa" value={brl(current?.closing ?? 0)} tone={(current?.closing ?? 0) >= 0 ? "success" : "destructive"}/>
        <StatCard label={`Entradas em ${year}`} value={brl(inflow)} tone="success"/>
        <StatCard label={`Saídas em ${year}`} value={brl(outflow)} tone="warning"/>
        <StatCard label="Saldo inicial do ano" value={brl(rows[0]?.opening ?? 0)}/>
      </div>
      <section className="mt-8 rounded-lg border bg-card p-4"><h2 className="mb-4 text-lg font-semibold">Entradas, saídas e saldo por mês</h2>
        <div className="h-72"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={chart}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/><XAxis dataKey="name" stroke="var(--muted-foreground)"/><YAxis stroke="var(--muted-foreground)" width={70}/><Tooltip formatter={(v: number) => brl(v)} contentStyle={{ background: "var(--card)", border: "1px solid var(--border)" }}/><Legend/>
          <Bar dataKey="Entradas" fill="var(--success)"/><Bar dataKey="Saídas" fill="var(--destructive)"/><Line dataKey="Saldo" stroke="var(--primary)" strokeWidth={2} dot={false}/></ComposedChart></ResponsiveContainer></div>
      </section>
      <section className="mt-8"><h2 className="mb-4 text-lg font-semibold">Fluxo mensal · {year}</h2><Table><TableHeader><TableRow>{["Mês","Saldo inicial","Entradas","Saídas","Variação","Saldo final"].map(h => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>{rows.map((r, i) => <TableRow key={r.month}><TableCell>{MONTHS[i]}</TableCell><TableCell className="whitespace-nowrap font-mono">{brl(r.opening)}</TableCell><TableCell className="whitespace-nowrap font-mono text-success">{brl(r.inflow)}</TableCell><TableCell className="whitespace-nowrap font-mono text-destructive">{brl(r.outflow)}</TableCell><TableCell className={`whitespace-nowrap font-mono ${r.net >= 0 ? "text-success" : "text-destructive"}`}>{brl(r.net)}</TableCell><TableCell className="whitespace-nowrap font-mono font-semibold">{brl(r.closing)}</TableCell></TableRow>)}</TableBody></Table></section>
      <div className="mt-6"><Button asChild variant="outline"><Link to="/lancamentos">Lançamentos</Link></Button></div>
    </>}
  </div>;
}
