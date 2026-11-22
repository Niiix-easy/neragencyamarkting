import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Target } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/ner/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useOrgTable } from "@/lib/db";
import { useOrg } from "@/lib/org";
import { useLiveTables } from "@/lib/live";
import { monthKpis } from "@/lib/ops";
import { GoalCards } from "@/components/ner/GoalCards";
import { ProjectGoalProgress } from "@/components/ner/ProjectGoalProgress";
import { UnitProjectDelivery } from "@/components/ner/UnitProjectDelivery";
import { useUnitReport } from "@/lib/unit-report-query";
import { goalValue } from "@/lib/monthly-project-goals";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/metas")({
  head: () => ({ meta: [{ title: "Metas de unidades e projetos — NER AGENCY OS" }, { name: "description", content: "Defina metas mensais de receita, leads, tarefas e entregas para cada unidade e projeto." }, { property: "og:title", content: "Metas de unidades e projetos — NER AGENCY OS" }, { property: "og:description", content: "Metas mensais com progresso automático por unidade e projeto." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const { org, orgs, setOrgId, can } = useOrg();
  const projectData = useUnitReport(false, true);
  const admin = can("approve");
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  useLiveTables(["payments", "leads", "tasks", "goals", "project_goals", "deliverables"], org?.id);
  const payments = useOrgTable("payments", org?.id);
  const leads = useOrgTable("leads", org?.id);
  const tasks = useOrgTable("tasks", org?.id);
  const goals = useOrgTable("goals", org?.id);
  const goal = (goals.data ?? []).find((g) => g.month === month);
  const k = monthKpis(month, payments.data ?? [], leads.data ?? [], tasks.data ?? []);
  const qc = useQueryClient();
  const [edit, setEdit] = useState<{ revenue: string; hot: string; tasks: string } | null>(null);
  const [projectEdit, setProjectEdit] = useState<{ project: string; tasks: string; deliveries: string } | null>(null);
  const projects = projectData.data.projects.filter(p => p.organization_id === org?.id && p.status !== "Cancelado");
  const projectSave = useMutation({
    mutationFn: async () => {
      if (!org || !projectEdit || !projects.some(p => p.id === projectEdit.project)) throw new Error("Selecione um projeto desta unidade.");
      const { error } = await supabase.from("project_goals").upsert({ organization_id: org.id, project_id: projectEdit.project, month, tasks_done_target: goalValue(projectEdit.tasks, true), deliverables_target: goalValue(projectEdit.deliveries, true) }, { onConflict: "organization_id,project_id,month" });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Metas do projeto salvas"); setProjectEdit(null); void qc.invalidateQueries({ queryKey: ["unit-report"] }); void qc.invalidateQueries({ queryKey: ["project_goals"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const save = useMutation({
    mutationFn: async () => {
      if (!org || !edit) throw new Error("Selecione uma unidade e informe as metas.");
      const { error } = await supabase.from("goals").upsert({ organization_id: org.id, month, revenue_target: goalValue(edit.revenue), hot_leads_target: goalValue(edit.hot, true), tasks_done_target: goalValue(edit.tasks, true) }, { onConflict: "organization_id,month" });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Metas salvas"); setEdit(null); void qc.invalidateQueries({ queryKey: ["goals"] }); void qc.invalidateQueries({ queryKey: ["unit-report"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader title="Metas de unidades e projetos" subtitle={org?.name ?? ""}
        actions={<div className="flex flex-wrap items-center gap-2">
          <Select value={org?.id ?? ""} onValueChange={id => { setOrgId(id); setEdit(null); setProjectEdit(null); }}><SelectTrigger aria-label="Unidade das metas" className="w-48"><SelectValue/></SelectTrigger><SelectContent>{orgs.filter(u => u.role !== "Cliente").map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent></Select>
          <Input aria-label="Mês" type="month" value={month} onChange={(e) => { if (e.target.value) { setMonth(e.target.value); setEdit(null); setProjectEdit(null); } }} className="w-40" />
          {admin && <Button variant="brand" disabled={goals.isLoading} onClick={() => setEdit({ revenue: String(goal?.revenue_target ?? 0), hot: String(goal?.hot_leads_target ?? 0), tasks: String(goal?.tasks_done_target ?? 0) })}><Target /> Definir metas</Button>}
        </div>} />
      {payments.isError || leads.isError || tasks.isError || goals.isError ? <p role="alert" className="text-destructive">Não foi possível carregar as metas da unidade.</p> : payments.isLoading || leads.isLoading || tasks.isLoading || goals.isLoading ? <p role="status" className="text-muted-foreground">Carregando metas…</p> : <GoalCards {...k} revenueTarget={Number(goal?.revenue_target ?? 0)} hotLeadsTarget={goal?.hot_leads_target ?? 0} tasksDoneTarget={goal?.tasks_done_target ?? 0} />}
      {edit && (
        <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="mt-6 grid max-w-3xl gap-3 sm:grid-cols-3">
          <div className="space-y-1"><Label htmlFor="g-rev">Receita (R$)</Label><Input id="g-rev" type="number" min="0" step="0.01" required value={edit.revenue} onChange={(e) => setEdit({ ...edit, revenue: e.target.value })} /></div>
          <div className="space-y-1"><Label htmlFor="g-hot">Leads quentes</Label><Input id="g-hot" type="number" min="0" step="1" required value={edit.hot} onChange={(e) => setEdit({ ...edit, hot: e.target.value })} /></div>
          <div className="space-y-1"><Label htmlFor="g-tasks">Tarefas concluídas</Label><Input id="g-tasks" type="number" min="0" step="1" required value={edit.tasks} onChange={(e) => setEdit({ ...edit, tasks: e.target.value })} /></div>
          <div className="flex gap-2 sm:col-span-3"><Button type="submit" variant="brand" disabled={save.isPending}>Salvar metas</Button><Button type="button" variant="ghost" onClick={() => setEdit(null)}>Cancelar</Button></div>
        </form>
      )}
      {projectData.isError ? <p role="alert" className="mt-8 text-destructive">Não foi possível carregar as metas dos projetos.</p> : projectData.isLoading ? <p role="status" className="mt-8">Carregando projetos…</p> : <>
        <UnitProjectDelivery data={projectData.data} units={org ? [{ id: org.id, name: org.name }] : []}/>
        <ProjectGoalProgress data={projectData.data} month={month} unitIds={org ? [org.id] : []}/>
        {admin && <div className="mt-4 flex flex-wrap gap-2"><Button variant="outline" disabled={!projects.length} onClick={() => { const project = projects[0]?.id ?? ""; const g = projectData.data.project_goals.find(g => g.project_id === project && g.organization_id === org?.id && g.month === month); setProjectEdit({ project, tasks: String(g?.tasks_done_target ?? 0), deliveries: String(g?.deliverables_target ?? 0) }); }}><Target/> Definir metas de projeto</Button>{projectData.data.project_goals.filter(g => g.organization_id === org?.id && g.month === month).map(g => <Button key={g.id} variant="outline" className="h-auto whitespace-normal py-2 text-left" onClick={() => setProjectEdit({ project: g.project_id, tasks: String(g.tasks_done_target), deliveries: String(g.deliverables_target) })}>Editar · {projects.find(p => p.id === g.project_id)?.name ?? "Projeto"}</Button>)}</div>}
      </>}
      {projectEdit && <form aria-label="Metas do projeto" className="mt-5 grid max-w-3xl gap-4 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); projectSave.mutate(); }}><div className="space-y-1 sm:col-span-2"><Label>Projeto</Label><Select value={projectEdit.project} onValueChange={id => { const g = projectData.data.project_goals.find(g => g.project_id === id && g.organization_id === org?.id && g.month === month); setProjectEdit({ project: id, tasks: String(g?.tasks_done_target ?? 0), deliveries: String(g?.deliverables_target ?? 0) }); }}><SelectTrigger aria-label="Projeto da meta"><SelectValue/></SelectTrigger><SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select></div><div className="space-y-1"><Label htmlFor="pg-tasks">Tarefas concluídas no mês</Label><Input id="pg-tasks" type="number" min="0" step="1" required value={projectEdit.tasks} onChange={e => setProjectEdit({ ...projectEdit, tasks: e.target.value })}/></div><div className="space-y-1"><Label htmlFor="pg-deliveries">Entregas com prazo no mês</Label><Input id="pg-deliveries" type="number" min="0" step="1" required value={projectEdit.deliveries} onChange={e => setProjectEdit({ ...projectEdit, deliveries: e.target.value })}/></div><div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={projectSave.isPending}>Salvar metas do projeto</Button><Button type="button" variant="ghost" onClick={() => setProjectEdit(null)}>Cancelar</Button></div></form>}
    </div>
  );
}
