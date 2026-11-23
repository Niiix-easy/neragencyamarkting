import { createFileRoute } from "@tanstack/react-router";
import { ResourcePage, opts } from "@/components/ner/ResourcePage";
import { StatusBadge } from "@/components/ner/PageHeader";
import { brl, dateBR } from "@/lib/format";
import { useOrg } from "@/lib/org";
import { useClientOptions, usePlanOptions } from "@/lib/options";

export const Route = createFileRoute("/_authenticated/propostas")({
  head: () => ({ meta: [{ title: "Propostas — NER AGENCY OS" }, { name: "description", content: "Propostas comerciais." }, { property: "og:title", content: "Propostas — NER AGENCY OS" }, { property: "og:description", content: "Propostas comerciais." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const { isClient } = useOrg();
  const clients = useClientOptions();
  const plans = usePlanOptions();
  if (isClient) return <p role="alert">Propostas comerciais são reservadas à equipe.</p>;
  return (
    <ResourcePage
      title="Propostas"
      subtitle="Propostas enviadas, valores de setup e recorrência."
      table="proposals"
      canWrite={!isClient}
      addLabel="Nova proposta"
      searchKeys={["title", "number", "responsible"]}
      defaults={{ status: "Rascunho" }}
      transform={(v) => ({ ...v, total_value: Number(v.setup_value || 0) + Number(v.recurring_value || 0) })}
      columns={[
        { key: "number", label: "Nº", className: "font-mono text-xs" },
        { key: "title", label: "Título", render: (r) => <div><p className="font-medium">{r.title}</p><p className="text-xs text-muted-foreground">{clients.label(r.client_id)}</p></div> },
        { key: "setup_value", label: "Setup", className: "text-right font-mono", render: (r) => brl(r.setup_value) },
        { key: "recurring_value", label: "Recorrente", className: "text-right font-mono", render: (r) => brl(r.recurring_value) },
        { key: "valid_until", label: "Validade", render: (r) => dateBR(r.valid_until) },
        { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
      ]}
      fields={[
        { key: "title", label: "Título", required: true },
        { key: "number", label: "Número" },
        { key: "client_id", label: "Cliente", type: "select", options: clients.options },
        { key: "plan_code", label: "Plano", type: "select", options: plans },
        { key: "setup_value", label: "Setup (R$)", type: "number" },
        { key: "recurring_value", label: "Recorrente (R$)", type: "number" },
        { key: "valid_until", label: "Válida até", type: "date" },
        { key: "responsible", label: "Responsável" },
        { key: "status", label: "Status", type: "select", options: opts(["Rascunho", "Enviada", "Aceita", "Recusada"]) },
      ]}
    />
  );
}
