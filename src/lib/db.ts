import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type TableName = keyof Database["public"]["Tables"];
export type Row<T extends TableName> = Database["public"]["Tables"][T]["Row"];

/** Org-scoped list read; RLS enforces access, the filter keeps the active tenant. */
export function useOrgTable<T extends TableName>(table: T, orgId: string | undefined, order = "created_at") {
  return useQuery({
    queryKey: [table, orgId],
    enabled: !!orgId,
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.from(table) as any)
        .select("*")
        .eq("organization_id", orgId)
        .order(order, { ascending: false });
      if (error) throw error;
      return (data ?? []) as Row<T>[];
    },
  });
}

export function useSave(table: TableName) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (values: Record<string, unknown> & { id?: string }) => {
      const { id, ...rest } = values;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const t = supabase.from(table) as any;
      const { error } = id ? await t.update(rest).eq("id", id) : await t.insert(rest);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [table] });
      if (table === "expense_plans") void qc.invalidateQueries({ queryKey: ["unit-report"] });
      toast.success("Salvo com sucesso");
    },
    onError: (e: Error) => toast.error(e.message.includes("row-level") ? "Seu perfil não tem permissão para isso." : e.message),
  });
}

export function useRemove(table: TableName) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase.from(table) as any).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [table] });
      if (table === "expense_plans") void qc.invalidateQueries({ queryKey: ["unit-report"] });
      toast.success("Removido");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
