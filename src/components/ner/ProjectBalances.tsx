import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "./PageHeader";
import { DueCell } from "./DueCell";
import { useOrgTable } from "@/lib/db";
import { useOrg } from "@/lib/org";
import { brl } from "@/lib/format";
import { projectBalance } from "@/lib/ops";

const ACTIVE = ["Planejamento", "Em andamento", "Em revisão"];

/** Saldo por projeto em andamento; atualiza ao vivo quando tarefas, horas ou projetos mudam. */
export function ProjectBalances() {
  const { org } = useOrg();
  const qc = useQueryClient();
  const projects = useOrgTable("projects", org?.id);
  const tasks = useOrgTable("tasks", org?.id);
  const hours = useOrgTable("time_entries", org?.id);

  useEffect(() => {
    if (!org) return;
    const ch = supabase.channel(`pnl-projects-${Math.random().toString(36).slice(2)}`);
    for (const table of ["tasks", "projects", "time_entries"] as const) {
      ch.on("postgres_changes", { event: "*", schema: "public", table, filter: `organization_id=eq.${org.id}` }, () => qc.invalidateQueries({ queryKey: [table] }));
    }
    ch.subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [org?.id, qc]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = (projects.data ?? []).filter((p) => ACTIVE.includes(p.status)).map((p) => ({ p, b: projectBalance(p, tasks.data ?? [], hours.data ?? []) }));

  return (
    <section className="mb-8" aria-label="Saldo por projeto">
      <h2 className="mb-3 text-lg font-semibold">Saldo dos projetos em andamento</h2>
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Projeto</TableHead><TableHead>Prazo</TableHead><TableHead>Status</TableHead><TableHead>Tarefas</TableHead><TableHead className="text-right">Orçamento</TableHead><TableHead className="text-right">Custo (horas)</TableHead><TableHead className="text-right">Saldo</TableHead></TableRow></TableHeader>
          <TableBody>
            {list.length === 0 && <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">Nenhum projeto em andamento.</TableCell></TableRow>}
            {list.map(({ p, b }) => (
              <TableRow key={p.id}>
                <TableCell className="font-medium">{p.name}</TableCell>
                <TableCell><DueCell status={p.status} due={p.due_date} /></TableCell>
                <TableCell><StatusBadge value={p.status} /></TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary" style={{ width: `${b.progress}%` }} /></div>
                    <span className="font-mono text-xs">{b.done}/{b.tasks}</span>
                    {b.lateTasks > 0 && <span className="text-xs text-destructive">{b.lateTasks} atrasada(s)</span>}
                  </div>
                </TableCell>
                <TableCell className="text-right font-mono">{brl(p.budget)}</TableCell>
                <TableCell className="text-right font-mono">{brl(b.cost)} <span className="text-xs text-muted-foreground">({b.hours}h)</span></TableCell>
                <TableCell className={`text-right font-mono ${b.balance < 0 ? "text-destructive" : "text-success"}`}>{brl(b.balance)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
