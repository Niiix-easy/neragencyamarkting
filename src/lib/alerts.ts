export type GoalAlert = { unit: string; metric: "Receita" | "Tarefas concluídas"; value: number; target: number; percent: number; level: "atingida" | "proxima" };
export function expenseAlerts<T extends { organization_id: string; due_date: string | null; amount: number | string; paid_amount: number | string }>(rows: T[], unitId: string, today: string, days = 7) {
  const start = Date.parse(`${today}T00:00:00Z`);
  return rows.flatMap(row => {
    const remaining = Math.max(0, Number(row.amount) - Number(row.paid_amount));
    if (row.organization_id !== unitId || !row.due_date || remaining <= 0) return [];
    const daysLeft = Math.round((Date.parse(`${row.due_date}T00:00:00Z`) - start) / 86400000);
    if (!Number.isFinite(daysLeft) || daysLeft > days) return [];
    return [{ row, remaining, daysLeft, level: daysLeft < 0 ? "Vencida" : daysLeft === 0 ? "Vence hoje" : "Vence em breve" }];
  }).sort((a, b) => a.daysLeft - b.daysLeft);
}
/** Alerta quando a métrica chega a `threshold`% da meta (padrão 80%) ou a atinge. */
export function goalAlerts(unit: string, kpis: { revenue: number; tasksDone: number }, goal: { revenue_target: number | string; tasks_done_target: number } | undefined, threshold = 80): GoalAlert[] {
  if (!goal) return [];
  const items = [{ metric: "Receita" as const, value: kpis.revenue, target: Number(goal.revenue_target) }, { metric: "Tarefas concluídas" as const, value: kpis.tasksDone, target: goal.tasks_done_target }];
  return items.filter(i => i.target > 0).flatMap(i => {
    const percent = Math.round((i.value / i.target) * 100);
    if (percent < threshold) return [];
    return [{ unit, ...i, percent, level: percent >= 100 ? "atingida" as const : "proxima" as const }];
  });
}
