import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Flame, ListChecks, TrendingUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/ner/PageHeader";
import { Input } from "@/components/ui/input";
import { useOrg } from "@/lib/org";
import { brl } from "@/lib/format";
import { pct } from "@/lib/ops";

export const Route = createFileRoute("/_authenticated/minhas-metas")({
  head: () => ({ meta: [{ title: "Metas da unidade — NER AGENCY OS" }, { name: "description", content: "Progresso da unidade em relação às metas do mês, no portal do cliente." }] }),
  component: Page,
});

function Page() {
  const { org } = useOrg();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const q = useQuery({
    queryKey: ["unit_goal_progress", org?.id, month], enabled: !!org?.id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("unit_goal_progress", { _org: org!.id, _month: month });
      if (error) throw error;
      return data?.[0] ?? null;
    },
  });
  const d = q.data;
  const cards = [
    { icon: TrendingUp, label: "Receita recebida", value: Number(d?.revenue ?? 0), target: Number(d?.revenue_target ?? 0), fmt: brl },
    { icon: Flame, label: "Leads quentes", value: d?.hot_leads ?? 0, target: d?.hot_leads_target ?? 0, fmt: String },
    { icon: ListChecks, label: "Tarefas concluídas", value: d?.tasks_done ?? 0, target: d?.tasks_done_target ?? 0, fmt: String },
  ];
  return (
    <div>
      <PageHeader title="Metas da unidade" subtitle={`Progresso de ${org?.name ?? ""} no mês escolhido.`}
        actions={<Input aria-label="Mês" type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-40" />} />
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((c) => {
          const p = pct(c.value, c.target);
          return (
            <article key={c.label} className="rounded-xl border bg-card p-5">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground"><c.icon className="size-4 text-primary" />{c.label}</p>
              <p className="mt-3 font-mono text-3xl font-semibold">{c.fmt(c.value)}</p>
              <p className="mt-1 text-xs text-muted-foreground">{c.target ? `Meta ${c.fmt(c.target)} · ${p}%` : "Sem meta definida"}</p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full ${p >= 100 ? "bg-success" : "bg-primary"}`} style={{ width: `${p}%` }} /></div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
