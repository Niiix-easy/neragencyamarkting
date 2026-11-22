export function openExpenses(unitId: string, expenses: { organization_id: string; amount: number | string; paid_amount: number | string; status: string }[]) {
  return expenses.filter(p => p.organization_id === unitId && p.status !== "Cancelado").reduce((sum, p) => sum + Math.max(0, Number(p.amount) - Number(p.paid_amount)), 0);
}