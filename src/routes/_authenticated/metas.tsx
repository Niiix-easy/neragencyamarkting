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

export const Route = createFileRoute("/_authenticated/metas")({
  head: () => ({ meta: [{ title: "Metas por unidade — NER AGENCY OS" }, { name: "description", content: "Metas mensais de receita, leads quentes e tarefas concluídas por unidade." }, { property: "og:title", content: "Metas por unidade — NER AGENCY OS" }, { property: "og:description", content: "Acompanhe os resultados mensais de cada unidade." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const { org, can } = useOrg();
  const admin = can("approve");
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  useLiveTables(["payments", "leads", "tasks", "goals"], org?.id);
  const payments = useOrgTable("payments", org?.id);
  const leads = useOrgTable("leads", org?.id);
  const tasks = useOrgTable("tasks", org?.id);
  const goals = useOrgTable("goals", org?.id);
  const goal = (goals.data ?? []).find((g) => g.month === month);
  const k = monthKpis(month, payments.data ?? [], leads.data ?? [], tasks.data ?? []);
  const qc = useQueryClient();
  const [edit, setEdit] = useState<{ revenue: string; hot: string; tasks: string } | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      if (!org || !edit) throw new Error("Selecione uma unidade e informe as metas.");
      const { error } = await supabase.from("goals").upsert({ organization_id: org.id, month, revenue_target: Number(edit.revenue), hot_leads_target: Number(edit.hot), tasks_done_target: Number(edit.tasks) }, { onConflict: "organization_id,month" });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Metas salvas"); setEdit(null); qc.invalidateQueries({ queryKey: ["goals"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader title="Metas por unidade" subtitle={org?.name ?? ""}
        actions={<div className="flex flex-wrap items-center gap-2">
          <Input aria-label="Mês" type="month" value={month} onChange={(e) => { if (e.target.value) { setMonth(e.target.value); setEdit(null); } }} className="w-40" />
          {admin && <Button variant="brand" onClick={() => setEdit({ revenue: String(goal?.revenue_target ?? ""), hot: String(goal?.hot_leads_target ?? ""), tasks: String(goal?.tasks_done_target ?? "") })}><Target /> Definir metas</Button>}
        </div>} />
      {payments.isError || leads.isError || tasks.isError || goals.isError ? <p role="alert" className="text-destructive">Não foi possível carregar as metas da unidade.</p> : payments.isLoading || leads.isLoading || tasks.isLoading || goals.isLoading ? <p role="status" className="text-muted-foreground">Carregando metas…</p> : <GoalCards {...k} revenueTarget={Number(goal?.revenue_target ?? 0)} hotLeadsTarget={goal?.hot_leads_target ?? 0} tasksDoneTarget={goal?.tasks_done_target ?? 0} />}
      {edit && (
        <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="mt-6 grid max-w-2xl gap-3 sm:grid-cols-4">
          <div className="space-y-1"><Label htmlFor="g-rev">Receita (R$)</Label><Input id="g-rev" type="number" min="0" value={edit.revenue} onChange={(e) => setEdit({ ...edit, revenue: e.target.value })} /></div>
          <div className="space-y-1"><Label htmlFor="g-hot">Leads quentes</Label><Input id="g-hot" type="number" min="0" value={edit.hot} onChange={(e) => setEdit({ ...edit, hot: e.target.value })} /></div>
          <div className="space-y-1"><Label htmlFor="g-tasks">Tarefas concluídas</Label><Input id="g-tasks" type="number" min="0" value={edit.tasks} onChange={(e) => setEdit({ ...edit, tasks: e.target.value })} /></div>
          <Button type="submit" variant="brand" className="self-end" disabled={save.isPending}>Salvar metas</Button>
        </form>
      )}
    </div>
  );
}
