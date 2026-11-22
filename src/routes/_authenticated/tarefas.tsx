import { createFileRoute } from "@tanstack/react-router";
import { ResourcePage, opts } from "@/components/ner/ResourcePage";
import { StatusBadge } from "@/components/ner/PageHeader";
import { DueCell } from "@/components/ner/DueCell";
import { useOrg } from "@/lib/org";
import { useLeadOptions, useProjectOptions } from "@/lib/options";

export const Route = createFileRoute("/_authenticated/tarefas")({
  head: () => ({ meta: [{ title: "Tarefas — NER AGENCY OS" }, { name: "description", content: "Tarefas da equipe com responsável, status e prazo." }, { property: "og:title", content: "Tarefas — NER AGENCY OS" }, { property: "og:description", content: "Tarefas da equipe com responsável, status e prazo." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const { can } = useOrg();
  const leads = useLeadOptions();
  const projects = useProjectOptions();
  return (
    <ResourcePage
      title="Tarefas" subtitle="Próximos passos de cada lead e projeto." table="tasks" canWrite={can("ops")}
      addLabel="Nova tarefa" searchKeys={["title", "responsible", "status"]} defaults={{ status: "A fazer", priority: "Média" }}
      columns={[
        { key: "title", label: "Tarefa", render: (r) => <div><p className="font-medium">{r.title}</p><p className="text-xs text-muted-foreground">{[r.lead_id && `Lead: ${leads.label(r.lead_id)}`, r.project_id && `Projeto: ${projects.label(r.project_id)}`].filter(Boolean).join(" · ") || "—"}</p></div> },
        { key: "responsible", label: "Responsável" },
        { key: "priority", label: "Prioridade", render: (r) => <StatusBadge value={r.priority} /> },
        { key: "due_date", label: "Prazo", render: (r) => <DueCell status={r.status} due={r.due_date} /> },
        { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
      ]}
      fields={[
        { key: "title", label: "Título", required: true },
        { key: "lead_id", label: "Lead", type: "select", options: leads.options },
        { key: "project_id", label: "Projeto", type: "select", options: projects.options },
        { key: "responsible", label: "Responsável" },
        { key: "priority", label: "Prioridade", type: "select", options: opts(["Baixa", "Média", "Alta", "Urgente"]) },
        { key: "status", label: "Status", type: "select", options: opts(["A fazer", "Em andamento", "Em revisão", "Concluída", "Cancelado"]) },
        { key: "due_date", label: "Prazo", type: "date" },
        { key: "description", label: "Descrição", type: "textarea" },
      ]}
    />
  );
}
