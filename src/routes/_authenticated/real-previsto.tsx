import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useUnitReport } from "@/lib/unit-report-query";
import { PageHeader } from "@/components/ner/PageHeader";
import { MonthlyFilters } from "@/components/ner/MonthlyFilters";
import { PlannedPerformance } from "@/components/ner/PlannedPerformance";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/_authenticated/real-previsto")({
  head: () => ({ meta: [{ title: "Real × previsto mensal — NER AGENCY OS" }, { name: "description", content: "Compare receita, custos, lucro e entregas com os planos e metas de cada mês." }, { property: "og:title", content: "Real × previsto mensal — NER AGENCY OS" }, { property: "og:description", content: "Desvios financeiros e entregas pendentes por unidade e mês." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});
function Page() {
  const q = useUnitReport();
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [unit, setUnit] = useState("all");
  if (!q.units.length) return <p>Seu perfil não tem acesso ao planejamento financeiro.</p>;
  return <div><PageHeader title="Real × previsto" subtitle="Financeiro e entregas · por mês e unidade" actions={<MonthlyFilters month={month} onMonth={setMonth} unit={unit} onUnit={setUnit} units={q.units}/>}/><Button asChild variant="outline"><Link to="/planejamento">Definir receitas e custos previstos</Link></Button>{q.isError ? <p role="alert">Não foi possível carregar o planejamento.</p> : q.isLoading ? <p role="status">Carregando planejamento…</p> : <PlannedPerformance month={month} units={q.units.filter(u => unit === "all" || u.id === unit)} data={q.data}/>}</div>;
}