import { Flame, ListChecks, TrendingUp } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { brl } from "@/lib/format";
import { pct } from "@/lib/ops";

type Props = {
  revenue: number;
  hotLeads: number;
  tasksDone: number;
  revenueTarget: number;
  hotLeadsTarget: number;
  tasksDoneTarget: number;
};

export function GoalCards(p: Props) {
  const cards = [
    { icon: TrendingUp, label: "Receita recebida", value: p.revenue, target: p.revenueTarget, fmt: brl },
    { icon: Flame, label: "Leads quentes", value: p.hotLeads, target: p.hotLeadsTarget, fmt: String },
    { icon: ListChecks, label: "Tarefas concluídas", value: p.tasksDone, target: p.tasksDoneTarget, fmt: String },
  ];
  return <div className="grid gap-4 md:grid-cols-3">
    {cards.map((c) => {
      const progress = pct(c.value, c.target);
      return <article key={c.label} aria-label={c.label} className="min-w-0 rounded-lg border bg-card p-5">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground"><c.icon className="size-4 shrink-0 text-primary" />{c.label}</p>
        <p className="mt-3 break-words font-mono text-2xl font-semibold">{c.fmt(c.value)}</p>
        <p className="mt-1 text-xs text-muted-foreground">{c.target ? `Meta ${c.fmt(c.target)} · ${progress}%` : "Sem meta definida"}</p>
        <Progress aria-label={c.label} value={progress} className="mt-3" />
      </article>;
    })}
  </div>;
}