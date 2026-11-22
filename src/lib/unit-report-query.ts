import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { roleCan, useOrg } from "./org";
import type { Row } from "./db";
import { emptyUnitData, type UnitData } from "./unit-report";

export function useUnitReport(manager = false) {
  const o = useOrg();
  const units = o.orgs.filter(u => roleCan(u.role, o.isSuperAdmin, manager ? "approve" : "finance"));
  const ids = units.map(u => u.id).sort();
  const query = useQuery({
    queryKey: ["unit-report", o.userId, manager, ...ids], enabled: ids.length > 0,
    refetchInterval: 15000,
    queryFn: async (): Promise<UnitData> => {
      async function read<T extends keyof UnitData>(table: T): Promise<Row<T>[]> {
        const rows: Row<T>[] = [];
        for (let offset = 0; ; offset += 1000) {
          const { data, error } = await supabase.from(table).select("*").filter("organization_id", "in", `(${ids.map(id => JSON.stringify(id)).join(",")})`).order("id").range(offset, offset + 999);
          if (error) throw error;
          const batch = data as unknown as Row<T>[];
          rows.push(...batch);
          if (batch.length < 1000) return rows;
        }
      }
      const [payments, payable_payments, receivables, payables, commissions, goals, leads, tasks, projects, time_entries] = await Promise.all([
        read("payments"), read("payable_payments"), read("receivables"), read("payables"), read("commissions"), read("goals"), read("leads"), read("tasks"), read("projects"), read("time_entries"),
      ]);
      return { payments, payable_payments, receivables, payables, commissions, goals, leads, tasks, projects, time_entries };
    },
  });
  return { ...query, units, data: query.data ?? emptyUnitData };
}