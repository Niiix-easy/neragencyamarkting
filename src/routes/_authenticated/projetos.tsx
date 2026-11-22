import { createFileRoute } from "@tanstack/react-router";
import { ResourcePage, opts } from "@/components/ner/ResourcePage";
import { StatusBadge } from "@/components/ner/PageHeader";
import { DueCell } from "@/components/ner/DueCell";
import { useOrg } from "@/lib/org";
import { useClientOptions, useLeadOptions } from "@/lib/options";

export const Route = createFileRoute("/_authenticated/projetos")({
  head: () => ({ meta: [{ title: "Projetos — NER AGENCY OS" }, { name: "description", content: "Projetos por lead e cliente, com status e prazos." }, { property: "og:title", content: "Projetos — NER AGENCY OS" }, { property: "og:description", content: "Projetos por lead e cliente, com status e prazos." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});



function Page() {
  const { can } = useOrg();
  const leads = useLeadOptions();
  const clients = useClientOptions();
  return (
    <ResourcePage
      title="Projetos" subtitle="O que está sendo entregue para cada lead e cliente." table="projects" canWrite={can("ops")}
      addLabel="Novo projeto" searchKeys={["name", "responsible", "status"]} defaults={{ status: "Planejamento", priority: "Média" }}
      columns={[
        { key: "name", label: "Projeto", render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-muted-foreground">{r.lead_id ? `Lead: ${leads.label(r.lead_id)}` : clients.label(r.client_id)}</p></div> },
        { key: "responsible", label: "Responsável" },
        { key: "priority", label: "Prioridade", render: (r) => <StatusBadge value={r.priority} /> },
        { key: "due_date", label: "Prazo", render: (r) => <DueCell status={r.status} due={r.due_date} /> },
        { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
      ]}
      fields={[
        { key: "name", label: "Nome", required: true },
        { key: "lead_id", label: "Lead", type: "select", options: leads.options },
        { key: "client_id", label: "Cliente", type: "select", options: clients.options },
        { key: "responsible", label: "Responsável" },
        { key: "priority", label: "Prioridade", type: "select", options: opts(["Baixa", "Média", "Alta", "Urgente"]) },
        { key: "status", label: "Status", type: "select", options: opts(["Planejamento", "Em andamento", "Em revisão", "Pausado", "Concluído", "Cancelado"]) },
        { key: "budget", label: "Orçamento (R$)", type: "number" },
        { key: "start_date", label: "Início", type: "date" },
        { key: "due_date", label: "Prazo", type: "date" },
        { key: "description", label: "Descrição", type: "textarea" },
      ]}
    />
  );
}
