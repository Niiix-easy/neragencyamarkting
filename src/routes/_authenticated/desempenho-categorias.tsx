import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader, StatCard } from "@/components/ner/PageHeader";
import { MonthlyFilters } from "@/components/ner/MonthlyFilters";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useUnitReport } from "@/lib/unit-report-query";
import { costCategories } from "@/lib/cost-categories";
import { brl } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/desempenho-categorias")({
  head: () => ({ meta: [{ title: "Desempenho por categoria de custo — NER AGENCY OS" }, { name: "description", content: "Compare despesas pagas e planejadas por categoria, com lucro mensal e rateio estimado." }, { property: "og:title", content: "Desempenho por categoria de custo — NER AGENCY OS" }, { property: "og:description", content: "Custos realizados e previstos por categoria, atualizados pelos pagamentos e planejamento." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }), component: Page,
});
function Page() {
  const q = useUnitReport();
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [unit, setUnit] = useState("all");
  const ids = q.units.filter(u => unit === "all" || u.id === unit).map(u => u.id);
  const result = costCategories(month, ids, q.data);
  if (!q.units.length) return <p>Sem acesso ao desempenho financeiro.</p>;
  return <div><PageHeader title="Desempenho por categoria de custo" subtitle="Despesas pagas × planejamento mensal" actions={<MonthlyFilters month={month} onMonth={setMonth} unit={unit} onUnit={setUnit} units={q.units}/>}/>
    {q.isError ? <p role="alert">Não foi possível carregar os custos.</p> : q.isLoading ? <p role="status">Carregando desempenho…</p> : <>
      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Receita recebida" value={brl(result.revenue)}/><StatCard label="Custos pagos" value={brl(result.paid)} tone="warning"/><StatCard label="Lucro realizado da unidade" value={brl(result.profit)} tone={result.profit >= 0 ? "success" : "destructive"}/><StatCard label="Custos previstos" value={brl(result.planned)}/></div>
      <section className="mb-8"><h2 className="mb-4 text-lg font-semibold">Custos por categoria · {month}</h2><div className="h-80 min-w-0"><ResponsiveContainer width="100%" height="100%"><BarChart data={result.rows} margin={{ bottom: 30 }}><CartesianGrid stroke="var(--border)" vertical={false}/><XAxis dataKey="category" stroke="var(--muted-foreground)" tick={{ fontSize: 11 }} interval={0}/><YAxis stroke="var(--muted-foreground)" tickFormatter={v => `${Number(v)/1000}k`}/><Tooltip formatter={v => brl(Number(v))} contentStyle={{ background: "var(--popover)", borderColor: "var(--border)", color: "var(--foreground)" }}/><Legend/><Bar dataKey="paid" name="Pago" fill="var(--primary)" isAnimationActive={false}/><Bar dataKey="planned" name="Previsto" fill="var(--warning)" isAnimationActive={false}/></BarChart></ResponsiveContainer></div></section>
      <Table><TableHeader><TableRow>{["Categoria", "Pago", "Previsto", "Desvio de custo", "Receita rateada (estimativa)", "Lucro rateado (estimativa)", "Lucro previsto rateado"].map(h => <TableHead key={h} className="min-w-32">{h}</TableHead>)}</TableRow></TableHeader><TableBody>{result.rows.map(r => <TableRow key={r.category}><TableCell className="min-w-48 font-medium">{r.category}</TableCell>{[r.paid,r.planned,r.difference,r.allocatedRevenue,r.allocatedProfit,r.allocatedPlannedProfit].map((v,i) => <TableCell key={i} className="whitespace-nowrap font-mono">{v === null ? "—" : brl(v)}</TableCell>)}</TableRow>)}{!result.rows.length && <TableRow><TableCell colSpan={7}>Nenhuma despesa neste mês.</TableCell></TableRow>}</TableBody></Table>
      <p className="mt-4 text-xs text-muted-foreground">Rateio estimado proporcional ao custo de cada categoria; não representa receita diretamente atribuída. O lucro realizado da unidade é receita recebida menos todos os custos pagos. Sem custos, não há rateio. Custos-base permanecem separados das despesas detalhadas.</p>
    </>}
  </div>;
}