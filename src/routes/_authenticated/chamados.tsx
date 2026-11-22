import { createFileRoute } from "@tanstack/react-router";
import { ResourcePage, opts } from "@/components/ner/ResourcePage";
import { StatusBadge } from "@/components/ner/PageHeader";
import { DueCell } from "@/components/ner/DueCell";
import { useOrg } from "@/lib/org";
import { useClientOptions, useLeadOptions } from "@/lib/options";

export const Route = createFileRoute("/_authenticated/chamados")({
  head: () => ({ meta: [{ title: "Chamados — NER AGENCY OS" }, { name: "description", content: "Chamados de leads e clientes com status e prazo de atendimento." }, { property: "og:title", content: "Chamados — NER AGENCY OS" }, { property: "og:description", content: "Chamados de leads e clientes com status e prazo de atendimento." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const { can } = useOrg();
  const leads = useLeadOptions();
  const clients = useClientOptions();
  return (
    <ResourcePage
      title="Chamados" subtitle="Solicitações e suporte, com prazo de atendimento." table="tickets" canWrite={can("ops")}
      addLabel="Novo chamado" searchKeys={["title", "responsible", "status", "category"]} defaults={{ status: "Aberto", priority: "Média" }}
      columns={[
        { key: "title", label: "Chamado", render: (r) => <div><p className="font-medium">{r.title}</p><p className="text-xs text-muted-foreground">{r.client_id ? clients.label(r.client_id) : r.lead_id ? `Lead: ${leads.label(r.lead_id)}` : "—"}{r.category ? ` · ${r.category}` : ""}</p></div> },
        { key: "responsible", label: "Responsável" },
        { key: "priority", label: "Prioridade", render: (r) => <StatusBadge value={r.priority} /> },
        { key: "due_date", label: "Prazo", render: (r) => <DueCell status={r.status} due={r.due_date} /> },
        { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
      ]}
      fields={[
        { key: "title", label: "Assunto", required: true },
        { key: "lead_id", label: "Lead", type: "select", options: leads.options },
        { key: "client_id", label: "Cliente", type: "select", options: clients.options },
        { key: "category", label: "Categoria", type: "select", options: opts(["Suporte", "Ajuste", "Financeiro", "Criativo", "Campanha", "Outro"]) },
        { key: "responsible", label: "Responsável" },
        { key: "priority", label: "Prioridade", type: "select", options: opts(["Baixa", "Média", "Alta", "Urgente"]) },
        { key: "status", label: "Status", type: "select", options: opts(["Aberto", "Em atendimento", "Aguardando cliente", "Resolvido", "Fechado"]) },
        { key: "due_date", label: "Prazo", type: "date" },
        { key: "description", label: "Descrição", type: "textarea" },
      ]}
    />
  );
}
