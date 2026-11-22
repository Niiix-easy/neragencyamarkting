export type GoalAlert = { unit: string; metric: "Receita" | "Tarefas concluídas"; value: number; target: number; percent: number; level: "atingida" | "proxima" };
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
