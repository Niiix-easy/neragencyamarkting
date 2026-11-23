import type { UnitData } from "./unit-report";
import { plannedPerformance } from "./financial-planning";

export function monthlyEfficiency(month: string, units: { id: string; name: string }[], data: UnitData, today = new Date().toISOString().slice(0, 10)) {
  return plannedPerformance(month.slice(0, 4), units, data, today).filter(r => r.month === month).map(row => {
    const projects = data.projects.filter(p => p.organization_id === row.unitId && p.status !== "Cancelado");
    const deliveries = data.deliverables.filter(d => d.organization_id === row.unitId && projects.some(p => p.id === d.project_id) && d.due_date?.slice(0, 7) === month && d.status !== "Cancelado");
    const delivered = deliveries.filter(d => d.status === "Concluído");
    const pending = deliveries.filter(d => d.status !== "Concluído");
    const goals = data.project_goals.filter(g => g.organization_id === row.unitId && g.month === month && projects.some(p => p.id === g.project_id));
    const target = goals.length ? goals.reduce((s, g) => s + g.deliverables_target, 0) : null;
    return { ...row, delivered, pending, deliveryTarget: target, deliveryDeviation: target === null ? null : delivered.length - target,
      deliveryRate: deliveries.length ? delivered.length / deliveries.length * 100 : null,
      margin: !row.future && row.revenue > 0 ? row.profit / row.revenue * 100 : null,
      costPerDelivery: !row.future && delivered.length ? row.costs / delivered.length : null,
      revenueDeviation: row.future || row.plannedRevenue === null ? null : row.revenue - row.plannedRevenue,
      profitDeviation: row.future || row.plannedProfit === null ? null : row.profit - row.plannedProfit,
    };
  });
}

const day = (date: string) => Date.parse(`${date.slice(0, 10)}T00:00:00Z`) / 86400000;
type Obligation = { id: string; organization_id: string; created_at: string; due_date: string | null; amount: number; status: string };
type Payment = { organization_id: string; amount: number; paid_at: string };
function timing(obligations: Obligation[], payments: (Payment & { obligationId: string })[], org: string, month: string, cutoff: string) {
  let weight = 0, days = 0, delayWeight = 0, delayDays = 0;
  const sample = payments.filter(p => p.organization_id === org && p.paid_at.slice(0, 7) === month && p.paid_at.slice(0, 10) <= cutoff);
  for (const payment of sample) {
    const obligation = obligations.find(o => o.id === payment.obligationId && o.organization_id === org);
    if (!obligation || payment.amount <= 0) continue;
    const elapsed = day(payment.paid_at) - day(obligation.created_at);
    if (Number.isFinite(elapsed) && elapsed >= 0) { weight += payment.amount; days += payment.amount * elapsed; }
    if (obligation.due_date) {
      const delay = day(payment.paid_at) - day(obligation.due_date);
      if (Number.isFinite(delay)) { delayWeight += payment.amount; delayDays += payment.amount * delay; }
    }
  }
  let open = 0, overdue = 0;
  for (const o of obligations.filter(o => o.organization_id === org && o.status !== "Cancelado" && o.created_at.slice(0, 10) <= cutoff)) {
    const paid = payments.filter(p => p.organization_id === org && p.obligationId === o.id && p.paid_at.slice(0, 10) <= cutoff).reduce((s, p) => s + p.amount, 0);
    const remaining = Math.max(0, o.amount - paid);
    open += remaining;
    if (o.due_date && o.due_date < cutoff) overdue += remaining;
  }
  return { averageDays: weight ? days / weight : null, delayDays: delayWeight ? delayDays / delayWeight : null, sampleAmount: weight, open, overdue };
}
export function cashEfficiency(month: string, units: { id: string; name: string }[], data: UnitData, today = new Date().toISOString().slice(0, 10)) {
  const end = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).toISOString().slice(0, 10);
  const cutoff = end < today ? end : today;
  return monthlyEfficiency(month, units, data, today).map(row => {
    const receipts = timing(data.receivables, data.payments.map(p => ({ ...p, obligationId: p.receivable_id })), row.unitId, month, cutoff);
    const expenses = timing(data.payables, data.payable_payments.map(p => ({ ...p, obligationId: p.payable_id })), row.unitId, month, cutoff);
    return { ...row, cutoff, receipts, expenses, cycle: receipts.averageDays === null || expenses.averageDays === null ? null : receipts.averageDays - expenses.averageDays,
      netOpen: receipts.open - expenses.open, balanceAfterOpen: row.balance + receipts.open - expenses.open };
  });
}