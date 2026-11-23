import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, StatCard } from "@/components/ner/PageHeader";
import { MonthlyFilters } from "@/components/ner/MonthlyFilters";
import { PlannedPerformance } from "@/components/ner/PlannedPerformance";
import { Button } from "@/components/ui/button";
import { plannedPerformance } from "@/lib/financial-planning";
import { useUnitReport } from "@/lib/unit-report-query";
import { brl } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/desempenho-financeiro")({
  head: () => ({ meta: [{ title: "Desempenho financeiro por unidade — NER AGENCY OS" }, { name: "description", content: "Receita, custos, lucro, saldo e desvios do planejamento de cada unidade." }, { property: "og:title", content: "Desempenho financeiro por unidade — NER AGENCY OS" }, { property: "og:description", content: "Compare cada unidade e acompanhe alertas financeiros mensais." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});
function Page() {
  const q = useUnitReport();
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [unit, setUnit] = useState("all");
  const units = q.units.filter(u => unit === "all" || u.id === unit);
  const rows = plannedPerformance(month.slice(0, 4), units, q.data).filter(r => r.month === month);
  if (!q.units.length) return <p>Seu perfil não tem acesso ao desempenho financeiro.</p>;
  return <div><PageHeader title="Desempenho financeiro por unidade" subtitle="Receita, custos, lucro e caixa · mensal" actions={<MonthlyFilters month={month} onMonth={setMonth} unit={unit} onUnit={setUnit} units={q.units}/>}/>
    {q.isError ? <p role="alert">Não foi possível carregar o desempenho.</p> : q.isLoading ? <p role="status">Carregando desempenho…</p> : <>
      {rows.map(r => <section key={r.unitId} className="mb-8"><h2 className="mb-3 text-lg font-semibold">{r.unitName}</h2><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[{ label: "Receita", value: r.revenue }, { label: "Custos", value: r.costs }, { label: "Lucro", value: r.profit }, { label: "Saldo em caixa", value: r.balance }].map(v => <StatCard key={v.label} label={v.label} value={r.future ? "—" : brl(v.value)}/>)}</div></section>)}
      <PlannedPerformance data={q.data} units={units} month={month}/>
      <Button asChild variant="outline" className="mt-6"><Link to="/planejamento">Planejamento mensal</Link></Button>
    </>}
  </div>;
}