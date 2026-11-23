import { useState } from "react";
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useUnitReport } from "@/lib/unit-report-query";
import { monthlyEfficiency, cashEfficiency } from "@/lib/efficiency";
import { brl } from "@/lib/format";
import { PageHeader, StatCard } from "./PageHeader";
import { MonthlyFilters } from "./MonthlyFilters";
import { MonthlyPlanDelivery } from "./MonthlyPlanDelivery";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const percent = (value: number | null) => value === null ? "—" : `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
const days = (value: number | null) => value === null ? "Sem amostra" : `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} dias`;
export function EfficiencyPanels({ cash = false }: { cash?: boolean }) {
  const q = useUnitReport();
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [unit, setUnit] = useState("all");
  const units = q.units.filter(u => unit === "all" || u.id === unit);
  const rows = monthlyEfficiency(month, units, q.data);
  const timing = cashEfficiency(month, units, q.data);
  if (!q.units.length) return <p>Seu perfil não tem acesso à eficiência financeira.</p>;
  return <div><PageHeader title={cash ? "Eficiência do caixa" : "Eficiência por unidade"} subtitle={cash ? "Prazos e capital em aberto · mensal" : "Margem, custos e entregas · mensal"} actions={<MonthlyFilters month={month} onMonth={setMonth} unit={unit} onUnit={setUnit} units={q.units}/>}/>
    {q.isError ? <p role="alert">Não foi possível carregar os indicadores.</p> : q.isLoading ? <p role="status">Carregando indicadores…</p> : cash ? <>
      {timing.map(r => <section key={r.unitId} className="mb-8"><h2 className="mb-4 text-lg font-semibold">{r.unitName}</h2><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Prazo médio de recebimento" value={r.future ? "—" : days(r.receipts.averageDays)}/><StatCard label="Prazo médio de pagamento" value={r.future ? "—" : days(r.expenses.averageDays)}/><StatCard label="Intervalo recebimento − pagamento" value={r.future ? "—" : days(r.cycle)}/><StatCard label="Saldo realizado" value={r.future ? "—" : brl(r.balance)}/></div></section>)}
      <p className="mb-5 text-xs text-muted-foreground">Prazos da criação até cada pagamento, ponderados pelo valor pago no mês. Intervalo positivo: recebimentos levam mais tempo. Datas anteriores à criação não entram na amostra.</p>
      <div className="h-80 min-w-0" aria-label="Impacto das obrigações no caixa"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={timing.filter(r => !r.future)}><CartesianGrid stroke="var(--border)" vertical={false}/><XAxis dataKey="unitName" stroke="var(--muted-foreground)"/><YAxis stroke="var(--muted-foreground)" tickFormatter={v => `${Number(v)/1000}k`}/><Tooltip formatter={v => brl(Number(v))} contentStyle={{ background: "var(--popover)", borderColor: "var(--border)", color: "var(--foreground)" }}/><Legend/><Bar dataKey="receipts.open" name="A receber" fill="var(--success)" isAnimationActive={false}/><Bar dataKey="expenses.open" name="A pagar" fill="var(--warning)" isAnimationActive={false}/><Line dataKey="balance" name="Saldo realizado" stroke="var(--primary)" isAnimationActive={false}/><Line dataKey="balanceAfterOpen" name="Saldo após quitação integral (cenário)" stroke="var(--chart-5)" strokeDasharray="5 4" isAnimationActive={false}/></ComposedChart></ResponsiveContainer></div>
      <Table><TableHeader><TableRow>{["Unidade", "Data de corte", "A receber", "A pagar", "Recebíveis vencidos", "Despesas vencidas", "Impacto líquido em aberto", "Saldo após quitação (cenário)", "Recebimento vs vencimento", "Pagamento vs vencimento", "Amostra recebida", "Amostra paga"].map(h => <TableHead key={h} className="whitespace-nowrap">{h}</TableHead>)}</TableRow></TableHeader><TableBody>{timing.map(r => <TableRow key={r.unitId}><TableCell className="min-w-40">{r.unitName}</TableCell><TableCell>{r.future ? "—" : r.cutoff}</TableCell>{[r.receipts.open, r.expenses.open, r.receipts.overdue, r.expenses.overdue, r.netOpen, r.balanceAfterOpen].map((n,i) => <TableCell key={i} className="whitespace-nowrap font-mono">{r.future ? "—" : brl(n)}</TableCell>)}<TableCell className="whitespace-nowrap">{r.future ? "—" : days(r.receipts.delayDays)}</TableCell><TableCell className="whitespace-nowrap">{r.future ? "—" : days(r.expenses.delayDays)}</TableCell><TableCell>{r.future ? "—" : brl(r.receipts.sampleAmount)}</TableCell><TableCell>{r.future ? "—" : brl(r.expenses.sampleAmount)}</TableCell></TableRow>)}</TableBody></Table>
      <p className="mt-3 text-xs text-muted-foreground">Cenário: saldo realizado + valores em aberto a receber − a pagar na data de corte, sem prazo de realização garantido. Não altera o caixa. Diferença vs vencimento: negativa = antecipado; positiva = atrasado. Meses futuros sem realizado.</p>
    </> : <>
      {rows.map(r => <section key={r.unitId} className="mb-8"><h2 className="mb-4 text-lg font-semibold">{r.unitName}</h2><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Margem de lucro de caixa" value={percent(r.margin)}/><StatCard label="Custo total da unidade" value={r.future ? "—" : brl(r.costs)}/><StatCard label="Custo por entrega concluída" value={r.costPerDelivery === null ? "—" : brl(r.costPerDelivery)}/><StatCard label="Entregas concluídas" value={percent(r.deliveryRate)}/></div><Progress className="mt-4" value={r.deliveryRate ?? 0} aria-label={`Progresso de entregas ${r.unitName}`}/><p className="mt-2 text-sm text-muted-foreground">{r.delivered.length} entregues · {r.pending.length} pendentes · meta {r.deliveryTarget ?? "não definida"}</p></section>)}
      <p className="text-xs text-muted-foreground">Margem = lucro de caixa ÷ receita recebida. Custo por entrega = custos pagos no mês ÷ entregas concluídas com vencimento no mês; indicador agregado, não custo atribuído ao projeto.</p>
      <MonthlyPlanDelivery month={month} units={units} data={q.data}/>
    </>}
  </div>;
}