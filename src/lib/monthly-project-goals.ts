import type { Row } from "./db";

export function goalValue(value: string, integer = false) {
  if (!value.trim()) throw new Error("Preencha todas as metas; use zero para não definir uma meta.");
  const n = Number(value.replace(",", "."));
  if (!Number.isFinite(n) || n < 0 || (integer ? !Number.isInteger(n) : Math.abs(n * 100 - Math.round(n * 100)) > 0.000001)) throw new Error(integer ? "Use quantidades inteiras não negativas." : "Use valores não negativos com até duas casas decimais.");
  return n;
}

export function projectGoalKpis(project: { id: string; organization_id: string }, month: string, tasks: Pick<Row<"tasks">, "project_id" | "organization_id" | "completed_at">[], deliverables: Pick<Row<"deliverables">, "project_id" | "organization_id" | "due_date" | "status">[]) {
  return {
    tasksDone: tasks.filter(t => t.organization_id === project.organization_id && t.project_id === project.id && t.completed_at?.slice(0, 7) === month).length,
    delivered: deliverables.filter(d => d.organization_id === project.organization_id && d.project_id === project.id && d.status === "Concluído" && d.due_date?.slice(0, 7) === month).length,
  };
}

export function projectGoalAlerts(month: string, units: { id: string; name: string }[], data: { project_goals: Pick<Row<"project_goals">, "id" | "organization_id" | "project_id" | "month" | "tasks_done_target" | "deliverables_target">[]; projects: Pick<Row<"projects">, "id" | "organization_id" | "name">[]; tasks: Parameters<typeof projectGoalKpis>[2]; deliverables: Parameters<typeof projectGoalKpis>[3] }) {
  return data.project_goals.filter(g => g.month === month).flatMap(g => {
    const unit = units.find(u => u.id === g.organization_id);
    const p = data.projects.find(p => p.id === g.project_id && p.organization_id === g.organization_id);
    if (!unit || !p) return [];
    const k = projectGoalKpis(p, month, data.tasks, data.deliverables);
    return [{ metric: "Tarefas", value: k.tasksDone, target: g.tasks_done_target }, { metric: "Entregas", value: k.delivered, target: g.deliverables_target }].flatMap(m => {
      const percent = m.target > 0 ? Math.round(m.value / m.target * 100) : 0;
      return percent >= 80 ? [{ ...m, percent, unit: unit.name, project: p.name, id: `${g.id}-${m.metric}`, level: percent >= 100 ? "atingida" : "proxima" }] : [];
    });
  });
}