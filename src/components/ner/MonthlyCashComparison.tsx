import { useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { UnitData } from "@/lib/unit-report";
import { cashProjection } from "@/lib/cash-projection";
import { brl } from "@/lib/format";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function MonthlyCashComparison({ data, units, detailed = false }: { data: UnitData; units: { id: string; name: string }[]; detailed?: boolean }) {
  const today = new Date().toISOString().slice(0, 10);
  const [year, setYear] = useState(today.slice(0, 4));
  const [unit, setUnit] = useState("all");
  const years = [...new Set([today.slice(0, 4), ...data.payments.map(p => p.paid_at.slice(0, 4)), ...data.payable_payments.map(p => p.paid_at.slice(0, 4)), ...data.receivables.flatMap(r => r.due_date ? [r.due_date.slice(0, 4)] : []), ...data.payables.flatMap(p => p.due_date ? [p.due_date.slice(0, 4)] : [])])].sort().reverse();
  const selected = units.filter(u => unit === "all" || u.id === unit);
  const rows = cashProjection(year, selected.map(u => u.id), data.payments, data.payable_payments, data.receivables, data.payables, today);
  const byUnit = selected.map(u => ({ ...u, rows: cashProjection(year, [u.id], data.payments, data.payable_payments, data.receivables, data.payables, today) }));
  return <section className="mt-6 min-w-0 border-t pt-5" aria-label="Comparação mensal de caixa">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h3 className="font-semibold">Saldo mensal · realizado e previsto</h3><div className="flex flex-wrap gap-2">
      <Select value={year} onValueChange={setYear}><SelectTrigger aria-label="Ano do painel de caixa" className="w-28"><SelectValue/></SelectTrigger><SelectContent>{years.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent></Select>
      <Select value={unit} onValueChange={setUnit}><SelectTrigger aria-label="Unidade do painel de caixa" className="w-56 max-w-full"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">Todas as unidades</SelectItem>{units.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent></Select>
    </div></div>
    <p className="mb-4 text-sm text-muted-foreground">Previsão atual: saldo recebido até {new Date(`${today}T12:00:00Z`).toLocaleDateString("pt-BR", { timeZone: "UTC" })} + cobranças em aberto − despesas em aberto, por vencimento. Atrasados entram no mês atual; itens sem vencimento não entram na previsão.</p>
    <div className="h-80 min-w-0" aria-label="Gráfico de saldo realizado e previsto"><ResponsiveContainer width="100%" height="100%"><LineChart data={rows}><CartesianGrid stroke="var(--border)" vertical={false}/><XAxis dataKey="label" stroke="var(--muted-foreground)"/><YAxis width={65} stroke="var(--muted-foreground)" tickFormatter={v => `${Number(v) / 1000}k`}/><Tooltip formatter={v => brl(Number(v))} contentStyle={{ background: "var(--popover)", borderColor: "var(--border)", color: "var(--foreground)" }}/><Legend/><Line name="Saldo realizado" dataKey="actual" stroke="var(--chart-1)" strokeWidth={2} isAnimationActive={false}/><Line name="Saldo previsto" dataKey="projected" stroke="var(--chart-4)" strokeWidth={2} strokeDasharray="5 4" isAnimationActive={false}/></LineChart></ResponsiveContainer></div>
    <Table><TableHeader><TableRow>{["Mês", "Entradas recebidas", "Saídas pagas", "Saldo realizado", "Saldo previsto"].map(h => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>{rows.map(row => <TableRow key={row.month}><TableCell className="whitespace-nowrap capitalize">{row.label} / {year}</TableCell><TableCell className="whitespace-nowrap font-mono">{row.actual === null ? "—" : brl(row.inflow)}</TableCell><TableCell className="whitespace-nowrap font-mono">{row.actual === null ? "—" : brl(row.outflow)}</TableCell><TableCell className="whitespace-nowrap font-mono">{row.actual === null ? "—" : brl(row.actual)}</TableCell><TableCell className="whitespace-nowrap font-mono">{row.projected === null ? "—" : brl(row.projected)}</TableCell></TableRow>)}</TableBody></Table>
    {detailed && <section className="mt-8" aria-label="Caixa mensal por unidade"><h3 className="mb-4 font-semibold">Entradas, saídas e saldos por unidade · {year}</h3><Table><TableHeader><TableRow>{["Mês", "Unidade", "Entradas recebidas", "Saídas pagas", "Saldo realizado", "Saldo previsto"].map(h => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>{rows.flatMap((row, index) => byUnit.map(u => {
      const r = u.rows[index];
      if (!r) return null;
      return <TableRow key={`${u.id}-${r.month}`}><TableCell className="whitespace-nowrap capitalize">{row.label} / {year}</TableCell><TableCell className="min-w-40">{u.name}</TableCell><TableCell className="whitespace-nowrap font-mono">{r.actual === null ? "—" : brl(r.inflow)}</TableCell><TableCell className="whitespace-nowrap font-mono">{r.actual === null ? "—" : brl(r.outflow)}</TableCell><TableCell className="whitespace-nowrap font-mono">{r.actual === null ? "—" : brl(r.actual)}</TableCell><TableCell className="whitespace-nowrap font-mono">{r.projected === null ? "—" : brl(r.projected)}</TableCell></TableRow>;
    }))}</TableBody></Table></section>}
  </section>;
}