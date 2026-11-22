import type { UnitData } from "@/lib/unit-report";
import { projectGoalKpis } from "@/lib/monthly-project-goals";
import { pct } from "@/lib/ops";
import { Progress } from "@/components/ui/progress";

export function ProjectGoalProgress({ data, month, unitIds }: { data: UnitData; month: string; unitIds: string[] }) {
  const goals = data.project_goals.filter(g => g.month === month && unitIds.includes(g.organization_id));
  return <section className="mt-8 border-t pt-6"><h2 className="mb-4 text-lg font-semibold">Metas dos projetos · {month}</h2>{!goals.length ? <p className="text-sm text-muted-foreground">Nenhuma meta de projeto definida para este mês.</p> : <div className="grid gap-4 lg:grid-cols-2">{goals.map(g => {
    const project = data.projects.find(p => p.id === g.project_id && p.organization_id === g.organization_id);
    if (!project) return null;
    const k = projectGoalKpis(project, month, data.tasks, data.deliverables);
    return <article key={g.id} aria-label={`Meta do projeto ${project.name}`} className="min-w-0 rounded-lg border bg-card p-5"><h3 className="font-medium">{project.name}</h3><div className="mt-3 space-y-4">{[{ label: "Tarefas concluídas no mês", value: k.tasksDone, target: g.tasks_done_target }, { label: "Entregas concluídas com prazo no mês", value: k.delivered, target: g.deliverables_target }].map(m => <div key={m.label}><p className="text-sm text-muted-foreground">{m.label}</p><p className="my-2 font-mono text-sm">{m.value} / {m.target || "Sem meta"} {m.target > 0 ? `· ${pct(m.value, m.target)}%` : ""}</p><Progress aria-label={`${m.label} ${project.name}`} value={pct(m.value, m.target)}/></div>)}</div></article>;
  })}</div>}</section>;
}