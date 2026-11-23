import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/ner/PageHeader";
import { brl } from "@/lib/format";
import { useOrg } from "@/lib/org";

export const Route = createFileRoute("/_authenticated/planos")({
  head: () => ({ meta: [{ title: "Planos Digital Studio — NER AGENCY OS" }, { name: "description", content: "Catálogo de planos comerciais." }, { property: "og:title", content: "Planos Digital Studio — NER AGENCY OS" }, { property: "og:description", content: "Catálogo de planos comerciais." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const { isClient } = useOrg();
  const { data = [], isLoading } = useQuery({
    queryKey: ["commercial_plans"],
    queryFn: async () => {
      const { data, error } = await supabase.from("commercial_plans").select("*").eq("is_active", true).order("setup_price");
      if (error) throw error;
      return data;
    },
  });
  if (isClient) return <p role="alert">Planos comerciais são reservados à equipe.</p>;
  return (
    <div>
      <PageHeader title="Planos Digital Studio" subtitle="Catálogo oficial usado em propostas e contratos." />
      {isLoading && <p className="text-muted-foreground">Carregando…</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.map((p) => (
          <div key={p.id} className="flex flex-col rounded-xl border bg-card p-6">
            <p className="font-mono text-[11px] uppercase tracking-wider text-primary">{p.category}</p>
            <h3 className="mt-2 text-lg font-semibold">{p.name}</h3>
            <p className="text-sm text-muted-foreground">{p.target_audience}</p>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-semibold">{brl(p.setup_price)}</span>
              <span className="text-xs text-muted-foreground">setup + {brl(p.recurring_price)}/{p.recurrence?.toLowerCase()}</span>
            </div>
            <ul className="mt-4 space-y-2 text-sm">
              {(Array.isArray(p.deliverables) ? (p.deliverables as string[]) : []).map((d) => (
                <li key={d} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" />{d}</li>
              ))}
            </ul>
            <p className="mt-auto pt-4 font-mono text-[11px] text-muted-foreground">{p.code}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
