import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { TableName } from "./db";

/** Recarrega as listas quando a tabela muda no banco (Realtime, já filtrado pelo RLS). */
export function useLiveTables(tables: TableName[], orgId: string | undefined) {
  const qc = useQueryClient();
  const key = tables.join(",");
  useEffect(() => {
    if (!orgId) return;
    const ch = supabase.channel(`live-${key}-${Math.random().toString(36).slice(2)}`);
    for (const table of tables) {
      ch.on("postgres_changes", { event: "*", schema: "public", table, filter: `organization_id=eq.${orgId}` }, () => {
        void qc.invalidateQueries({ queryKey: [table] });
        void qc.invalidateQueries({ queryKey: ["unit-report"] });
      });
    }
    ch.subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [orgId, key, qc]); // eslint-disable-line react-hooks/exhaustive-deps
}
