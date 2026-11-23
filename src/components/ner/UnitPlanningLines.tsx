import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { plannedPerformance } from "@/lib/financial-planning";
import type { UnitData } from "@/lib/unit-report";
import { brl } from "@/lib/format";

export function UnitPlanningLines({ year, units, data }: { year: string; units: { id: string; name: string }[]; data: UnitData }) {
  const rows = plannedPerformance(year, units, data);
  const chart = Array.from({ length: 12 }, (_, i) => {
    const month = `${year}-${String(i + 1).padStart(2, "0")}`;
    const values = rows.filter(r => r.month === month);
    return { month, ...Object.fromEntries(values.flatMap(r => [[`real_${r.unitId}`, r.future ? null : r.revenue], [`plan_${r.unitId}`, r.plannedRevenue]])) };
  });
  const colors = ["var(--primary)", "var(--warning)", "var(--success)", "var(--chart-5)"];
  return <section className="mb-8">
    <h2 className="mb-4 text-lg font-semibold">Receita prevista × recebida por unidade</h2>
    <div className="h-80 min-w-0" aria-label="Linhas de planejamento mensal por unidade">
      <ResponsiveContainer width="100%" height="100%"><LineChart data={chart}>
        <CartesianGrid stroke="var(--border)" vertical={false}/>
        <XAxis dataKey="month" stroke="var(--muted-foreground)" tickFormatter={m => String(m).slice(5)}/>
        <YAxis stroke="var(--muted-foreground)" tickFormatter={v => `${Number(v) / 1000}k`}/>
        <Tooltip formatter={v => brl(Number(v))} contentStyle={{ background: "var(--popover)", borderColor: "var(--border)", color: "var(--foreground)" }}/><Legend/>
        {units.flatMap((u, i) => [
          <Line key={`real_${u.id}`} dataKey={`real_${u.id}`} name={`${u.name} · Recebida`} stroke={colors[i % colors.length]} strokeWidth={2} connectNulls={false} isAnimationActive={false}/>,
          <Line key={`plan_${u.id}`} dataKey={`plan_${u.id}`} name={`${u.name} · Prevista`} stroke={colors[i % colors.length]} strokeWidth={2} strokeDasharray="6 4" connectNulls={false} isAnimationActive={false}/>,
        ])}
      </LineChart></ResponsiveContainer>
    </div>
  </section>;
}