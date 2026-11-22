import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useOrg } from "./org";

export function useClientOptions() {
  const { org } = useOrg();
  const { data = [] } = useQuery({
    queryKey: ["clients", org?.id, "options"],
    enabled: !!org,
    queryFn: async () => (await supabase.from("clients").select("id, name").eq("organization_id", org!.id).order("name")).data ?? [],
  });
  return {
    options: data.map((c) => ({ value: c.id, label: c.name })),
    label: (id: string | null | undefined) => data.find((c) => c.id === id)?.name ?? "—",
  };
}

export function usePlanOptions() {
  const { data = [] } = useQuery({
    queryKey: ["commercial_plans", "options"],
    queryFn: async () => (await supabase.from("commercial_plans").select("code, name").order("setup_price")).data ?? [],
  });
  return data.map((p) => ({ value: p.code, label: p.name }));
}

function useNamed(table: "leads" | "projects", labelCol: "name") {
  const { org } = useOrg();
  const { data = [] } = useQuery({
    queryKey: [table, org?.id, "options"],
    enabled: !!org,
    queryFn: async () => ((await supabase.from(table).select(`id, ${labelCol}`).eq("organization_id", org!.id).order(labelCol)).data ?? []) as { id: string; name: string }[],
  });
  return {
    options: data.map((c) => ({ value: c.id, label: c.name })),
    label: (id: string | null | undefined) => data.find((c) => c.id === id)?.name ?? "—",
  };
}
export const useLeadOptions = () => useNamed("leads", "name");
export const useProjectOptions = () => useNamed("projects", "name");
