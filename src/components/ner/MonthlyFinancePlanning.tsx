import { useState } from "react";
import { useUnitReport } from "@/lib/unit-report-query";
import { useOrg } from "@/lib/org";
import { Input } from "@/components/ui/input";
import { PlannedPerformance } from "./PlannedPerformance";

export function MonthlyFinancePlanning() {
  const q = useUnitReport();
  const o = useOrg();
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const units = q.units.filter(u => u.id === o.org?.id);
  return <section className="mb-8 mt-8 border-t pt-6"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">Planejamento mensal da unidade</h2><Input type="month" aria-label="Mês do planejamento no P&L" className="w-40" value={month} onChange={e => { if (e.target.value) setMonth(e.target.value); }}/></div>{q.isError ? <p role="alert">Não foi possível carregar a comparação mensal.</p> : q.isLoading ? <p role="status">Carregando planejamento…</p> : <PlannedPerformance month={month} data={q.data} units={units}/>}</section>;
}