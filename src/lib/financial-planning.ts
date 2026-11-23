import type { Row } from "./db";
import { monthlyPerformance } from "./monthly-performance";

export function expensePlanTotal(org: string, month: string, expenses: Row<"expense_plans">[]) {
  return expenses.filter(e => e.organization_id === org && e.due_date.slice(0, 7) === month && e.status !== "Cancelado").reduce((sum, e) => sum + Number(e.amount), 0);
}

export function plannedPerformance(year: string, units: { id: string; name: string }[], data: { payments: Row<"payments">[]; payable_payments: Row<"payable_payments">[]; financial_plans: Row<"financial_plans">[]; expense_plans?: Row<"expense_plans">[] }, today = new Date().toISOString().slice(0, 10)) {
  const currentMonth = today.slice(0, 7);
  const inflows = data.payments.filter(p => p.paid_at <= today);
  const outflows = data.payable_payments.filter(p => p.paid_at <= today);
  return units.flatMap(unit => {
    let projected: number | null = inflows.filter(p => p.organization_id === unit.id).reduce((s, p) => s + Number(p.amount), 0) - outflows.filter(p => p.organization_id === unit.id).reduce((s, p) => s + Number(p.amount), 0);
    return monthlyPerformance(year, [unit.id], inflows, outflows).map(row => {
    const plan = data.financial_plans.find(p => p.organization_id === unit.id && p.month === row.month);
    const itemizedCosts = expensePlanTotal(unit.id, row.month, data.expense_plans ?? []);
    const plannedCosts = plan ? Number(plan.costs) + itemizedCosts : itemizedCosts > 0 ? itemizedCosts : null;
    const opening = row.balance - row.profit;
    const plannedProfit = plan ? Number(plan.revenue) - (plannedCosts ?? 0) : null;
    const plannedBalance: number | null = plannedProfit === null ? null : row.month > currentMonth ? projected === null ? null : projected + plannedProfit : opening + plannedProfit;
    if (row.month >= currentMonth) projected = plannedBalance;
    const elapsed = row.month === currentMonth ? Number(today.slice(8, 10)) / new Date(Date.UTC(Number(year), Number(row.month.slice(5, 7)), 0)).getUTCDate() : 1;
    const expectedProfit = plannedProfit === null ? null : plannedProfit * elapsed;
    const expectedBalance = expectedProfit === null ? null : opening + expectedProfit;
    return { ...row, unitId: unit.id, unitName: unit.name, opening, itemizedCosts, plannedRevenue: plan ? Number(plan.revenue) : null, plannedCosts, plannedProfit, plannedBalance, expectedProfit, expectedBalance, future: row.month > currentMonth };
    });
  });
}

export function financialDeviation(actual: number, expected: number | null) {
  if (expected === null) return null;
  const difference = actual - expected;
  const pct = expected === 0 ? null : difference / Math.abs(expected) * 100;
  return { difference, pct, alert: expected === 0 ? Math.abs(difference) >= 0.01 : Math.abs(difference) + 1e-8 >= Math.abs(expected) * 0.2 };
}

export function planAmount(value: string) {
  if (!value.trim()) throw new Error("Preencha receita e custos previstos.");
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0 || amount >= 1e14 || Math.abs(amount * 100 - Math.round(amount * 100)) > 1e-6) throw new Error("Use valores não negativos com até duas casas decimais.");
  return amount;
}