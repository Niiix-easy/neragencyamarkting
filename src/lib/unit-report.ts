import type { Row } from "./db";
import { financeSummary } from "./finance";
import { monthKpis, projectBalance } from "./ops";

export type UnitData = {
  expense_plans: Row<"expense_plans">[];
  financial_plans: Row<"financial_plans">[];
  payments: Row<"payments">[]; payable_payments: Row<"payable_payments">[]; receivables: Row<"receivables">[]; payables: Row<"payables">[];
  commissions: Row<"commissions">[]; goals: Row<"goals">[]; leads: Row<"leads">[];
  tasks: Row<"tasks">[]; projects: Row<"projects">[]; time_entries: Row<"time_entries">[]; deliverables: Row<"deliverables">[]; project_goals: Row<"project_goals">[];
};
export const emptyUnitData: UnitData = { expense_plans: [], financial_plans: [], payments: [], payable_payments: [], receivables: [], payables: [], commissions: [], goals: [], leads: [], tasks: [], projects: [], time_entries: [], deliverables: [], project_goals: [] };
export function monthlyRevenue(year: string, units: { id: string; name: string }[], payments: Pick<Row<"payments">, "organization_id" | "paid_at" | "amount">[], goals: Pick<Row<"goals">, "organization_id" | "month" | "revenue_target">[] = []) {
  return Array.from({ length: 12 }, (_, i) => {
    const month = `${year}-${String(i + 1).padStart(2, "0")}`;
    const values = Object.fromEntries(units.map(u => [u.id, payments.filter(p => p.organization_id === u.id && p.paid_at.slice(0, 7) === month).reduce((s, p) => s + Number(p.amount), 0)]));
    const comparisons = units.map(u => {
      const goal = goals.find(g => g.organization_id === u.id && g.month === month);
      const target = goal ? Number(goal.revenue_target) : null;
      const revenue = values[u.id] ?? 0;
      return { id: u.id, name: u.name, revenue, target, deviation: target === null ? null : revenue - target, deviationPct: target !== null && target > 0 ? Math.round(((revenue - target) / target) * 10000) / 100 : null };
    });
    const targets = Object.fromEntries(comparisons.map(c => [`target_${c.id}`, c.target]));
    return { month, label: new Date(`${month}-01T12:00:00Z`).toLocaleDateString("pt-BR", { month: "short", timeZone: "UTC" }), values, targets, comparisons, total: Object.values(values).reduce((a,b) => a+b, 0) };
  });
}
/** Realized cash P&L uses actual transaction dates, never due dates or unpaid obligations. */
export function monthlyPnl(year: string, units: { id: string; name: string }[], payments: Pick<Row<"payments">, "organization_id" | "paid_at" | "amount">[], expenses: Pick<Row<"payable_payments">, "organization_id" | "paid_at" | "amount">[], goals: Pick<Row<"goals">, "organization_id" | "month" | "revenue_target">[] = []) {
  return monthlyRevenue(year, units, payments, goals).map(row => {
    const comparisons = row.comparisons.map(c => {
      const paid = expenses.filter(p => p.organization_id === c.id && p.paid_at.slice(0, 7) === row.month).reduce((sum, p) => sum + Number(p.amount), 0);
      return { ...c, paid, result: c.revenue - paid };
    });
    const paid = comparisons.reduce((sum, c) => sum + c.paid, 0);
    return { ...row, comparisons, paid, result: row.total - paid, results: Object.fromEntries(comparisons.map(c => [`result_${c.id}`, c.result])) };
  });
}
export function unitReport(id: string, month: string, data: UnitData) {
  const scoped = <T extends { organization_id: string }>(rows: T[]) => rows.filter(r => r.organization_id === id);
  const tasks = scoped(data.tasks);
  return {
    kpis: monthKpis(month, scoped(data.payments), scoped(data.leads), tasks),
    goal: scoped(data.goals).find(g => g.month === month),
    finance: financeSummary(scoped(data.receivables), scoped(data.payables), scoped(data.commissions)),
    projects: scoped(data.projects).filter(p => !["Concluído", "Cancelado"].includes(p.status)).map(p => ({ ...p, ...projectBalance(p, tasks, scoped(data.time_entries)) })),
  };
}type Cash = { organization_id: string; paid_at: string; amount: number | string };
/** Fluxo de caixa mensal: entradas (payments) e saídas (payable_payments) por data de transação, com saldo acumulado desde o início. */
export function cashFlow(year: string, unitIds: string[], inflows: Cash[], outflows: Cash[]) {
  const ids = new Set(unitIds);
  const sum = (rows: Cash[], test: (m: string) => boolean) => rows.filter(r => ids.has(r.organization_id) && test(r.paid_at.slice(0, 7))).reduce((s, r) => s + Number(r.amount), 0);
  let balance = sum(inflows, m => m < `${year}-01`) - sum(outflows, m => m < `${year}-01`);
  return Array.from({ length: 12 }, (_, i) => {
    const month = `${year}-${String(i + 1).padStart(2, "0")}`;
    const opening = balance;
    const inflow = sum(inflows, m => m === month), outflow = sum(outflows, m => m === month);
    balance = opening + inflow - outflow;
    return { month, opening, inflow, outflow, net: inflow - outflow, closing: balance };
  });
}
