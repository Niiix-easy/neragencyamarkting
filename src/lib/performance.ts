import type { Row } from "./db";
import { isHotLead, isLate } from "./ops";

export function unitPerformance(id: string, month: string, leads: Row<"leads">[], tasks: Row<"tasks">[], today = new Date().toISOString().slice(0,10)) {
  const unitLeads = leads.filter(l => l.organization_id === id);
  const unitTasks = tasks.filter(t => t.organization_id === id);
  const monthTasks = unitTasks.filter(t => t.due_date?.slice(0,7) === month || t.completed_at?.slice(0,7) === month);
  return {
    leads: unitLeads,
    tasks: monthTasks,
    newLeads: unitLeads.filter(l => l.created_at.slice(0,7) === month).length,
    hotLeads: unitLeads.filter(isHotLead).length,
    tasksDone: unitTasks.filter(t => t.completed_at?.slice(0,7) === month).length,
    lateTasks: monthTasks.filter(t => isLate(t.status, t.due_date, today)).length,
  };
}