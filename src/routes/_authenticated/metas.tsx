import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Flame, ListChecks, Target, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/ner/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useOrgTable } from "@/lib/db";
import { useOrg } from "@/lib/org";
import { useLiveTables } from "@/lib/live";
import { brl } from "@/lib/format";
import { monthKpis, pct } from "@/lib/ops";

export const Route = createFileRoute("/_authenticated/metas")({
  head: () => ({ meta: [{ title: "Metas & KPIs — NER AGENCY OS" }, { name: "description", content: "Metas mensais de receita, leads quentes e tarefas concluídas, atualizadas ao vivo." }] }),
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
      const { error } = await supabase.from("goals").upsert({ organization_id: org!.id, month, revenue_target: Number(edit!.revenue), hot_leads_target: Number(edit!.hot), tasks_done_target: Number(edit!.tasks) }, { onConflict: "organization_id,month" });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Metas salvas"); setEdit(null); qc.invalidateQueries({ queryKey: ["goals"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const cards = [
    { icon: TrendingUp, label: "Receita recebida", value: k.revenue, target: Number(goal?.revenue_target ?? 0), fmt: brl, hint: "Pagamentos recebidos no mês" },
    { icon: Flame, label: "Leads quentes", value: k.hotLeads, target: goal?.hot_leads_target ?? 0, fmt: String, hint: "Classificados Quente ou pontuação ≥ 70" },
    { icon: ListChecks, label: "Tarefas concluídas", value: k.tasksDone, target: goal?.tasks_done_target ?? 0, fmt: String, hint: "Concluídas dentro do mês" },
  ];

  return (
    <div>
      <PageHeader title="Metas & KPIs" subtitle={`Resultado de ${org?.name ?? ""} contra as metas do mês, atualizado ao vivo.`}
        actions={<div className="flex items-center gap-2">
          <Input aria-label="Mês" type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-40" />
          {admin && <Button variant="brand" onClick={() => setEdit({ revenue: String(goal?.revenue_target ?? ""), hot: String(goal?.hot_leads_target ?? ""), tasks: String(goal?.tasks_done_target ?? "") })}><Target /> Definir metas</Button>}
        </div>} />
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((c) => {
          const p = pct(c.value, c.target);
          return (
            <article key={c.label} className="rounded-xl border bg-card p-5">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground"><c.icon className="size-4 text-primary" />{c.label}</p>
              <p className="mt-3 font-mono text-3xl font-semibold">{c.fmt(c.value)}</p>
              <p className="mt-1 text-xs text-muted-foreground">{c.target ? `Meta ${c.fmt(c.target)} · ${p}%` : "Sem meta definida"}</p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full ${p >= 100 ? "bg-success" : "bg-primary"}`} style={{ width: `${p}%` }} /></div>
              <p className="mt-2 text-[11px] text-muted-foreground">{c.hint}</p>
            </article>
          );
        })}
      </div>
      {edit && (
        <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="mt-6 grid max-w-2xl gap-3 rounded-xl border bg-card p-4 sm:grid-cols-4">
          <div className="space-y-1"><Label htmlFor="g-rev">Receita (R$)</Label><Input id="g-rev" type="number" min="0" value={edit.revenue} onChange={(e) => setEdit({ ...edit, revenue: e.target.value })} /></div>
          <div className="space-y-1"><Label htmlFor="g-hot">Leads quentes</Label><Input id="g-hot" type="number" min="0" value={edit.hot} onChange={(e) => setEdit({ ...edit, hot: e.target.value })} /></div>
          <div className="space-y-1"><Label htmlFor="g-tasks">Tarefas concluídas</Label><Input id="g-tasks" type="number" min="0" value={edit.tasks} onChange={(e) => setEdit({ ...edit, tasks: e.target.value })} /></div>
          <Button type="submit" variant="brand" className="self-end" disabled={save.isPending}>Salvar metas</Button>
        </form>
      )}
    </div>
  );
}
