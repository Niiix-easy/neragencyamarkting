import type { UnitData } from "@/lib/unit-report";
import { monthlyEfficiency } from "@/lib/efficiency";
import { brl } from "@/lib/format";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function MonthlyPlanDelivery({ data, units, month }: { data: UnitData; units: { id: string; name: string }[]; month: string }) {
  const rows = monthlyEfficiency(month, units, data);
  const money = (n: number | null) => n === null ? "—" : brl(n);
  return <section className="mt-8 border-t pt-6" aria-label="Planejamento e entregas do mês">
    <h2 className="mb-4 text-lg font-semibold">Planejamento e entregas · {month}</h2>
    <Table><TableHeader><TableRow>{["Unidade", "Receita prevista", "Recebida", "Desvio de receita", "Lucro previsto", "Lucro realizado", "Desvio de lucro", "Meta de entregas", "Entregue", "Falta entregar", "Desvio de entregas"].map(h => <TableHead className="whitespace-nowrap" key={h}>{h}</TableHead>)}</TableRow></TableHeader>
      <TableBody>{rows.map(r => <TableRow key={r.unitId}><TableCell className="min-w-40 font-medium">{r.unitName}</TableCell>{[r.plannedRevenue, r.future ? null : r.revenue, r.revenueDeviation, r.plannedProfit, r.future ? null : r.profit, r.profitDeviation].map((v, i) => <TableCell key={i} className="whitespace-nowrap font-mono">{money(v)}</TableCell>)}<TableCell>{r.deliveryTarget ?? "Sem meta"}</TableCell><TableCell>{r.delivered.length}</TableCell><TableCell>{r.pending.length}</TableCell><TableCell>{r.deliveryDeviation ?? "—"}</TableCell></TableRow>)}</TableBody>
    </Table>
    <p className="mt-3 text-xs text-muted-foreground">Desvio = realizado − previsto do mês completo. Entregas por vencimento; meta dos projetos. Receita recebida não inclui orçamento ou entregas.</p>
    <div className="mt-5 grid gap-5 lg:grid-cols-2">{rows.map(r => <div key={r.unitId} className="min-w-0"><h3 className="mb-3 font-medium">{r.unitName}</h3><div className="grid gap-4 sm:grid-cols-2">{[{ title: "Entregue", items: r.delivered }, { title: "Falta entregar", items: r.pending }].map(group => <div key={group.title}><h4 className="mb-2 text-sm font-medium">{group.title} · {group.items.length}</h4>{group.items.length ? <ul className="space-y-2 text-sm text-muted-foreground">{group.items.map(d => <li key={d.id} className="break-words">{d.title}<span className="block text-xs">{data.projects.find(p => p.id === d.project_id)?.name} · {d.due_date} · {d.status}</span></li>)}</ul> : <p className="text-sm text-muted-foreground">Nenhum item neste mês.</p>}</div>)}</div></div>)}</div>
  </section>;
}