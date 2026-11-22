import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/ner/PageHeader";
import { Input } from "@/components/ui/input";
import { useOrg } from "@/lib/org";
import { GoalCards } from "@/components/ner/GoalCards";

export const Route = createFileRoute("/_authenticated/minhas-metas")({
  head: () => ({ meta: [{ title: "Metas da unidade — Portal NER" }, { name: "description", content: "Progresso mensal da unidade no portal do cliente." }, { property: "og:title", content: "Metas da unidade — Portal NER" }, { property: "og:description", content: "Receita, leads quentes e tarefas concluídas da unidade." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const { org } = useOrg();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const q = useQuery({
    queryKey: ["unit_goal_progress", org?.id, month], enabled: !!org?.id,
    refetchInterval: 15_000,
    queryFn: async () => {
      if (!org) throw new Error("Selecione uma unidade.");
      const { data, error } = await supabase.rpc("unit_goal_progress", { _org: org.id, _month: month });
      if (error) throw error;
      return data?.[0] ?? null;
    },
  });
  const d = q.data;
  return (
    <div>
      <PageHeader title="Metas da unidade" subtitle={org?.name ?? ""}
        actions={<Input aria-label="Mês" type="month" value={month} onChange={(e) => { if (e.target.value) setMonth(e.target.value); }} className="w-40" />} />
      {q.isError ? <p role="alert" className="text-destructive">Não foi possível carregar as metas da unidade.</p> : q.isPending ? <p role="status" className="text-muted-foreground">Carregando metas…</p> : <GoalCards revenue={Number(d?.revenue ?? 0)} hotLeads={d?.hot_leads ?? 0} tasksDone={d?.tasks_done ?? 0} revenueTarget={Number(d?.revenue_target ?? 0)} hotLeadsTarget={d?.hot_leads_target ?? 0} tasksDoneTarget={d?.tasks_done_target ?? 0} />}
    </div>
  );
}
