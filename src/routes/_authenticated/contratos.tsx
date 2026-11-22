import { createFileRoute } from "@tanstack/react-router";
import { ResourcePage, opts } from "@/components/ner/ResourcePage";
import { StatusBadge } from "@/components/ner/PageHeader";
import { brl, dateBR } from "@/lib/format";
import { useOrg } from "@/lib/org";
import { useClientOptions, usePlanOptions } from "@/lib/options";

export const Route = createFileRoute("/_authenticated/contratos")({
  head: () => ({ meta: [{ title: "Contratos — NER AGENCY OS" }, { name: "description", content: "Contratos ativos e recorrência." }, { property: "og:title", content: "Contratos — NER AGENCY OS" }, { property: "og:description", content: "Contratos ativos e recorrência." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const { isClient } = useOrg();
  const clients = useClientOptions();
  const plans = usePlanOptions();
  return (
    <ResourcePage
      title="Contratos"
      subtitle="Contratos vigentes, recorrência e vigência."
      table="contracts"
      canWrite={!isClient}
      addLabel="Novo contrato"
      searchKeys={["title", "number", "service_type"]}
      defaults={{ status: "Ativo", recurrence: "Mensal" }}
      transform={(v) => ({ ...v, value: Number(v.recurring_value || 0) })}
      columns={[
        { key: "number", label: "Nº", className: "font-mono text-xs" },
        { key: "title", label: "Contrato", render: (r) => <div><p className="font-medium">{r.title}</p><p className="text-xs text-muted-foreground">{clients.label(r.client_id)}</p></div> },
        { key: "service_type", label: "Serviço" },
        { key: "recurring_value", label: "Valor/mês", className: "text-right font-mono", render: (r) => brl(r.recurring_value) },
        { key: "start_date", label: "Vigência", render: (r) => `${dateBR(r.start_date)} → ${dateBR(r.end_date)}` },
        { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
      ]}
      fields={[
        { key: "title", label: "Título", required: true },
        { key: "number", label: "Número" },
        { key: "client_id", label: "Cliente", type: "select", options: clients.options },
        { key: "plan_code", label: "Plano", type: "select", options: plans },
        { key: "service_type", label: "Serviço", type: "select", options: opts(["Performance", "Landing Page", "Site", "E-commerce", "Software", "Audiovisual", "Consultoria"]) },
        { key: "setup_value", label: "Setup (R$)", type: "number" },
        { key: "recurring_value", label: "Recorrente (R$)", type: "number" },
        { key: "recurrence", label: "Recorrência", type: "select", options: opts(["Mensal", "Trimestral", "Anual", "Único"]) },
        { key: "start_date", label: "Início", type: "date" },
        { key: "end_date", label: "Fim", type: "date" },
        { key: "status", label: "Status", type: "select", options: opts(["Ativo", "Pausado", "Encerrado", "Cancelado"]) },
      ]}
    />
  );
}
