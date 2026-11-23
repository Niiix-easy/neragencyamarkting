import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useOrg } from "./org";
import type { Row } from "./db";
import { emptyUnitData, type UnitData } from "./unit-report";

export function useUnitReport(manager = false, operations = false) {
  const o = useOrg();
  const units = o.orgs.filter(u => o.canInOrg(u.id, operations ? "ops" : manager ? "approve" : "finance"));
  const ids = units.map(u => u.id).sort();
  const qc = useQueryClient();
  const unitKey = ids.join(",");
  useEffect(() => {
    if (!unitKey) return;
    const channel = supabase.channel(`unit-report-${Math.random().toString(36).slice(2)}`);
    for (const id of unitKey.split(",")) {
      for (const table of (operations ? ["goals", "leads", "tasks", "projects", "deliverables", "project_goals"] : ["financial_plans", "expense_plans", "payments", "payable_payments", "receivables", "payables", "goals", "leads", "tasks", "projects", "time_entries", "deliverables", "project_goals"])) {
        channel.on("postgres_changes", { event: "*", schema: "public", table, filter: `organization_id=eq.${id}` }, () => { void qc.invalidateQueries({ queryKey: ["unit-report"] }); });
      }
    }
    channel.subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [unitKey, qc, operations]);
  const query = useQuery({
    queryKey: ["unit-report", o.userId, manager, operations, JSON.stringify(units.map(u => u.permissions)), ...ids], enabled: ids.length > 0,
    refetchInterval: 15000,
    queryFn: async (): Promise<UnitData> => {
      async function read<T extends keyof UnitData>(table: T): Promise<Row<T>[]> {
        const allowedIds = ids.filter(id => o.canInOrg(id, table === "goals" || table === "project_goals" ? "goals" : operations ? "ops" : "finance"));
        if (!allowedIds.length) return [];
        const rows: Row<T>[] = [];
        for (let offset = 0; ; offset += 1000) {
          const { data, error } = await supabase.from(table).select("*").filter("organization_id", "in", `(${allowedIds.map(id => JSON.stringify(id)).join(",")})`).order("id").range(offset, offset + 999);
          if (error) throw error;
          const batch = data as unknown as Row<T>[];
          rows.push(...batch);
          if (batch.length < 1000) return rows;
        }
      }
      if (operations) {
        const [goals, leads, tasks, projects, deliverables, project_goals] = await Promise.all([read("goals"), read("leads"), read("tasks"), read("projects"), read("deliverables"), read("project_goals")]);
        return { ...emptyUnitData, goals, leads, tasks, projects, deliverables, project_goals };
      }
      const [expense_plans, financial_plans, payments, payable_payments, receivables, payables, commissions, goals, leads, tasks, projects, time_entries, deliverables, project_goals] = await Promise.all([
        read("expense_plans"),
        read("financial_plans"),
        read("payments"), read("payable_payments"), read("receivables"), read("payables"), read("commissions"), read("goals"), read("leads"), read("tasks"), read("projects"), read("time_entries"), read("deliverables"), read("project_goals"),
      ]);
      return { expense_plans, financial_plans, payments, payable_payments, receivables, payables, commissions, goals, leads, tasks, projects, time_entries, deliverables, project_goals };
    },
  });
  return { ...query, units, data: query.data ?? emptyUnitData };
}