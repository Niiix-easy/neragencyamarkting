import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { LeadAiPanel } from "@/components/ner/LeadAiPanel";
import type { Row } from "@/lib/db";
import { ResourcePage, opts } from "@/components/ner/ResourcePage";
import { StatusBadge } from "@/components/ner/PageHeader";
import { brl, dateBR } from "@/lib/format";
import { useOrg } from "@/lib/org";

export const Route = createFileRoute("/_authenticated/crm")({
  head: () => ({ meta: [{ title: "CRM & Leads — NER AGENCY OS" }, { name: "description", content: "Leads e origem de aquisição." }, { property: "og:title", content: "CRM & Leads — NER AGENCY OS" }, { property: "og:description", content: "Leads e origem de aquisição." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const { can } = useOrg();
  const [lead, setLead] = useState<Row<"leads"> | null>(null);
  return (
    <>
    <LeadAiPanel lead={lead} onClose={() => setLead(null)} />
    <ResourcePage
      title="CRM & Leads"
      subtitle="Todos os leads com origem, campanha e valor estimado."
      table="leads"
      canWrite={can("crm")}
      addLabel="Novo lead"
      searchKeys={["name", "email", "company", "source", "utm_campaign"]}
      defaults={{ status: "Novo" }}
      columns={[
        { key: "name", label: "Lead", render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-muted-foreground">{r.email}</p></div> },
        { key: "company", label: "Empresa" },
        { key: "source", label: "Origem", render: (r) => <div>{r.source ?? "—"}{r.utm_campaign && <p className="font-mono text-[11px] text-muted-foreground">{r.utm_campaign}</p>}</div> },
        { key: "estimated_value", label: "Valor estimado", className: "text-right font-mono", render: (r) => brl(r.estimated_value) },
        { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
        { key: "qualification_status", label: "Plano", render: (r) => <StatusBadge value={r.qualification_status} /> },
        { key: "ai_score", label: "Qualificação", render: (r) => (
          <button type="button" onClick={() => setLead(r)} className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 px-2 py-1 text-xs text-primary hover:bg-primary/10">
            <Sparkles className="size-3.5" />{r.ai_score != null ? `${r.ai_score} · notas` : "Notas & IA"}
          </button>
        ) },
        { key: "created_at", label: "Entrada", render: (r) => dateBR(r.created_at) },
      ]}
      fields={[
        { key: "name", label: "Nome", required: true },
        { key: "email", label: "E-mail", type: "email" },
        { key: "phone", label: "Telefone" },
        { key: "company", label: "Empresa" },
        { key: "segment", label: "Segmento" },
        { key: "source", label: "Origem", type: "select", options: opts(["Meta Ads", "Google Ads", "TikTok Ads", "Orgânico", "Indicação", "Site", "Outro"]) },
        { key: "utm_campaign", label: "UTM campaign" },
        { key: "estimated_value", label: "Valor estimado (R$)", type: "number" },
        { key: "status", label: "Status", type: "select", options: opts(["Novo", "Qualificado", "Em contato", "Convertido", "Perdido"]) },
      ]}
    />
    </>
  );
}
