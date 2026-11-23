import { AlertTriangle, TrendingUp } from "lucide-react";
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { financialDeviation, plannedPerformance } from "@/lib/financial-planning";
import type { UnitData } from "@/lib/unit-report";
import { brl } from "@/lib/format";
import { MonthlyPlanDelivery } from "./MonthlyPlanDelivery";

export function PlannedPerformance({ data, units, month, annual = false }: { data: UnitData; units: { id: string; name: string }[]; month: string; annual?: boolean }) {
  const today = new Date().toISOString().slice(0, 10);
  const all = plannedPerformance(month.slice(0, 4), units, data, today);
  const current = all.filter(r => r.month === month);
  const alerts = current.flatMap(row => row.future ? [] : ([{ metric: "Lucro", actual: row.profit, expected: row.expectedProfit }, { metric: "Saldo em caixa", actual: row.balance, expected: row.expectedBalance }]).flatMap(metric => {
    const deviation = financialDeviation(metric.actual, metric.expected);
    return deviation?.alert ? [{ ...metric, ...deviation, unitName: row.unitName }] : [];
  }));
  const display = annual ? all : current;
  const money = (value: number | null) => value === null ? "Sem plano" : brl(value);
  return <>
    <MonthlyPlanDelivery data={data} units={units} month={month}/>
    <section className="mt-8">
      <h2 className="mb-3 text-lg font-semibold">Desvios da previsão · {month}</h2>
      <p className="mb-4 text-xs text-muted-foreground">Limite: 20% · Mês em andamento: previsão proporcional aos dias decorridos em UTC. Previsão zero: qualquer diferença a partir de R$ 0,01.</p>
      <div className="grid gap-3 lg:grid-cols-2">
        {alerts.map((a, i) => <div role="alert" key={`${a.unitName}-${a.metric}-${i}`} className={`rounded-lg border p-4 ${a.difference < 0 ? "border-destructive/40 bg-destructive/10" : "border-success/40 bg-success/10"}`}>
          <div className="flex items-center gap-2 font-semibold">{a.difference < 0 ? <AlertTriangle className="size-4 text-destructive"/> : <TrendingUp className="size-4 text-success"/>}{a.unitName} · {a.metric}</div>
          <p className="mt-2 text-sm">{a.difference < 0 ? "Abaixo" : "Acima"} da previsão: {brl(Math.abs(a.difference))}{a.pct === null ? " (base zero)" : ` (${Math.abs(a.pct).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%)`}</p>
          <p className="mt-1 text-xs text-muted-foreground">Realizado {brl(a.actual)} · Previsto {money(a.expected)}</p>
        </div>)}
      </div>
      {!alerts.length && <p className="text-sm text-muted-foreground">{current.some(r => r.plannedProfit === null) ? "Há unidades sem planejamento neste mês." : current.every(r => r.future) ? "Mês futuro: sem desvios realizados." : "Nenhum desvio acima do limite."}</p>}
    </section>
    <section className="mt-8">
      <h2 className="mb-4 text-lg font-semibold">Realizado × planejamento · {annual ? month.slice(0, 4) : month}</h2>
      <div className="h-80 min-w-0" aria-label="Gráfico de desempenho por unidade">
        <ResponsiveContainer width="100%" height="100%"><ComposedChart data={display.map(r => ({ ...r, label: annual ? `${r.label} · ${r.unitName}` : r.unitName, profit: r.future ? null : r.profit, balance: r.future ? null : r.balance }))}>
          <CartesianGrid stroke="var(--border)" vertical={false}/><XAxis dataKey="label" stroke="var(--muted-foreground)"/><YAxis stroke="var(--muted-foreground)" tickFormatter={v => `${Number(v) / 1000}k`}/>
          <Tooltip formatter={v => brl(Number(v))} contentStyle={{ background: "var(--popover)", borderColor: "var(--border)", color: "var(--foreground)" }}/><Legend/>
          <Bar dataKey="profit" name="Lucro realizado" fill="var(--success)" isAnimationActive={false}/><Bar dataKey="plannedProfit" name="Lucro previsto" fill="var(--warning)" isAnimationActive={false}/>
          <Line dataKey="balance" name="Saldo realizado" stroke="var(--primary)" strokeWidth={2} isAnimationActive={false}/><Line dataKey="plannedBalance" name="Saldo previsto no fechamento" stroke="var(--chart-5)" strokeDasharray="5 4" connectNulls={false} isAnimationActive={false}/>
        </ComposedChart></ResponsiveContainer>
      </div>
      <Table><TableHeader><TableRow>{["Mês", "Unidade", "Receita", "Custos", "Lucro", "Saldo", "Receita prevista", "Custos previstos", "Lucro previsto", "Saldo previsto no fechamento"].map(h => <TableHead key={h} className="whitespace-nowrap">{h}</TableHead>)}</TableRow></TableHeader>
        <TableBody>{display.map(r => <TableRow key={`${r.month}-${r.unitId}`}><TableCell className="whitespace-nowrap">{r.month}</TableCell><TableCell className="min-w-32 font-medium">{r.unitName}</TableCell>{[r.revenue, r.costs, r.profit, r.balance].map((v, i) => <TableCell key={i} className="whitespace-nowrap font-mono">{r.future ? "—" : brl(v)}</TableCell>)}{[r.plannedRevenue, r.plannedCosts, r.plannedProfit, r.plannedBalance].map((v, i) => <TableCell key={i} className="whitespace-nowrap font-mono text-muted-foreground">{money(v)}</TableCell>)}</TableRow>)}</TableBody>
      </Table>
      <p className="mt-3 text-xs text-muted-foreground">Saldo previsto no fechamento: saldo inicial realizado + receita prevista − custos previstos; meses futuros carregam os planos anteriores. Meses sem plano interrompem a projeção. Planejamento não registra recebimentos nem pagamentos.</p>
    </section>
  </>;
}