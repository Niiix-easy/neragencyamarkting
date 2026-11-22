import { cashFlow } from "./unit-report";

type Payment = { organization_id: string; paid_at: string; amount: number | string };
type Obligation = { organization_id: string; due_date: string | null; amount: number | string; paid_amount: number | string; status: string };

/** Projection is a current outlook, not a historical budget or a revenue target. */
export function cashProjection(year: string, unitIds: string[], inflows: Payment[], outflows: Payment[], receivables: Obligation[], payables: Obligation[], today: string) {
  const currentMonth = today.slice(0, 7);
  const actualInflows = inflows.filter(p => p.paid_at.slice(0, 10) <= today);
  const actualOutflows = outflows.filter(p => p.paid_at.slice(0, 10) <= today);
  const rows = cashFlow(year, unitIds, actualInflows, actualOutflows);
  const ids = new Set(unitIds);
  const pending = (items: Obligation[], month: string) => items.reduce((sum, item) => {
    if (!ids.has(item.organization_id) || item.status === "Cancelado" || !item.due_date) return sum;
    const dueMonth = item.due_date.slice(0, 7);
    return dueMonth <= month ? sum + Math.max(0, Number(item.amount) - Number(item.paid_amount)) : sum;
  }, 0);
  return rows.map(row => ({
    ...row,
    label: new Date(`${row.month}-01T12:00:00Z`).toLocaleDateString("pt-BR", { month: "short", timeZone: "UTC" }),
    actual: row.month <= currentMonth ? row.closing : null,
    projected: row.month >= currentMonth ? row.closing + pending(receivables, row.month) - pending(payables, row.month) : null,
  }));
}