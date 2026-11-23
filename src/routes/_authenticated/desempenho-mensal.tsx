import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader, StatCard } from "@/components/ner/PageHeader";
import { MonthlyFilters } from "@/components/ner/MonthlyFilters";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useUnitReport } from "@/lib/unit-report-query";
import { monthlyPerformance } from "@/lib/monthly-performance";
import { brl } from "@/lib/format";
import { PlannedPerformance } from "@/components/ner/PlannedPerformance";

export const Route = createFileRoute("/_authenticated/desempenho-mensal")({
  head: () => ({ meta: [{ title: "Desempenho por mês — NER AGENCY OS" }, { name: "description", content: "Receita, custos, lucro e saldo em caixa por mês, com gráfico, para acompanhar o mês em andamento." }, { property: "og:title", content: "Desempenho por mês — NER AGENCY OS" }, { property: "og:description", content: "Painel mensal de receita, custos, lucro e caixa das unidades, atualizado pelos lançamentos." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const q = useUnitReport();
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [unit, setUnit] = useState("all");
  const units = q.units.filter((u) => unit === "all" || unit === u.id);
  const year = month.slice(0, 4);
  const today = new Date().toISOString().slice(0, 10);
  const rows = monthlyPerformance(year, units.map((u) => u.id), q.data.payments.filter(p => p.paid_at <= today), q.data.payable_payments.filter(p => p.paid_at <= today));
  const current = rows.find((r) => r.month === month);
  if (!q.units.length) return <p>Seu perfil não tem acesso ao desempenho financeiro.</p>;
  return (
    <div>
      <PageHeader
        title="Desempenho por mês"
        subtitle="Receita, custos, lucro e saldo em caixa · regime de caixa"
        actions={<MonthlyFilters month={month} onMonth={setMonth} unit={unit} onUnit={setUnit} units={q.units} />}
      />
      {q.isError ? (
        <p role="alert">Não foi possível carregar o desempenho.</p>
      ) : q.isLoading ? (
        <p role="status">Carregando desempenho…</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label={`Receita de ${current?.label ?? month}`} value={brl(current?.revenue ?? 0)} tone="success" />
            <StatCard label={`Custos de ${current?.label ?? month}`} value={brl(current?.costs ?? 0)} tone="warning" />
            <StatCard label="Lucro do mês" value={brl(current?.profit ?? 0)} tone={(current?.profit ?? 0) >= 0 ? "success" : "destructive"} />
            <StatCard label="Saldo em caixa" value={brl(current?.balance ?? 0)} tone={(current?.balance ?? 0) >= 0 ? "primary" : "destructive"} />
          </div>

          <PlannedPerformance data={q.data} units={units} month={month}/>
          <section className="mt-8">
            <h2 className="mb-4 text-lg font-semibold">Receita, custos e caixa · {year}</h2>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={rows} margin={{ top: 8, right: 12, bottom: 0, left: 12 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="label" className="text-xs" />
                  <YAxis className="text-xs" tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
                  <Tooltip
                    formatter={(value: number, name: string) => [brl(value), name]}
                    labelFormatter={(label: string) => `Mês: ${label}`}
                    contentStyle={{ background: "var(--card)", borderColor: "var(--border)", color: "var(--foreground)" }}
                  />
                  <Bar dataKey="revenue" name="Receita" fill="var(--success)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="costs" name="Custos" fill="var(--warning)" radius={[4, 4, 0, 0]} />
                  <Line type="monotone" dataKey="profit" name="Lucro" stroke="var(--primary)" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="balance" name="Saldo em caixa" stroke="var(--muted-foreground)" strokeWidth={2} strokeDasharray="5 5" dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="mt-8">
            <h2 className="mb-4 text-lg font-semibold">Mês a mês · {year}</h2>
            <Table>
              <TableHeader>
                <TableRow>{["Mês", "Receita", "Custos", "Lucro", "Saldo em caixa"].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.month} className={r.month === month ? "bg-accent/40" : undefined}>
                    <TableCell className="min-w-24 font-medium">{r.label}</TableCell>
                    <TableCell className="whitespace-nowrap font-mono">{brl(r.revenue)}</TableCell>
                    <TableCell className="whitespace-nowrap font-mono">{brl(r.costs)}</TableCell>
                    <TableCell className={`whitespace-nowrap font-mono ${r.profit >= 0 ? "text-success" : "text-destructive"}`}>{brl(r.profit)}</TableCell>
                    <TableCell className={`whitespace-nowrap font-mono ${r.balance >= 0 ? "" : "text-destructive"}`}>{brl(r.balance)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>

          <div className="mt-6 flex flex-wrap gap-2">
            <Button asChild variant="outline"><Link to="/planejamento">Planejamento mensal</Link></Button>
            <Button asChild variant="outline"><Link to="/kpis-mensais">KPIs mensais</Link></Button>
            <Button asChild variant="outline"><Link to="/caixa-mensal">Caixa mensal</Link></Button>
            <Button asChild variant="outline"><Link to="/lancamentos">Lançamentos</Link></Button>
          </div>
        </>
      )}
    </div>
  );
}
