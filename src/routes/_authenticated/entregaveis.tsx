import { createFileRoute } from "@tanstack/react-router";
import { ResourcePage, opts } from "@/components/ner/ResourcePage";
import { StatusBadge } from "@/components/ner/PageHeader";
import { DueCell } from "@/components/ner/DueCell";
import { useOrg } from "@/lib/org";
import { useLeadOptions, useProjectOptions } from "@/lib/options";
import { brl, dateBR } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/entregaveis")({
  head: () => ({ meta: [{ title: "Entregáveis — NER AGENCY OS" }, { name: "description", content: "Peças e materiais entregues por projeto, com prazo e status." }, { property: "og:title", content: "Entregáveis — NER AGENCY OS" }, { property: "og:description", content: "Peças e materiais entregues por projeto, com prazo e status." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const { can } = useOrg();
  const leads = useLeadOptions();
  const projects = useProjectOptions();
  const link = (r: { project_id: string | null; lead_id: string | null }) => [r.project_id && `Projeto: ${projects.label(r.project_id)}`, r.lead_id && `Lead: ${leads.label(r.lead_id)}`].filter(Boolean).join(" · ") || "—";
  void brl; void dateBR; void DueCell; void StatusBadge; void opts;
  return (
    <ResourcePage
      title="Entregáveis" subtitle="Peças e materiais entregues por projeto, com prazo e status." table="deliverables" canWrite={can("ops")} addLabel="Novo entregável" searchKeys={["title", "kind", "responsible", "status"]} defaults={{ status: "A fazer" }}
      columns={[{ key: "title", label: "Entregável", render: (r) => <div><p className="font-medium">{r.title}</p><p className="text-xs text-muted-foreground">{link(r)}</p></div> },
        { key: "kind", label: "Tipo" },
        { key: "responsible", label: "Responsável" },
        { key: "due_date", label: "Prazo", render: (r) => <DueCell status={r.status} due={r.due_date} /> },
        { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },]}
      fields={[
        { key: "project_id", label: "Projeto", type: "select", options: projects.options },
        { key: "lead_id", label: "Lead", type: "select", options: leads.options },
        { key: "title", label: "Título", required: true },
        { key: "kind", label: "Tipo", type: "select", options: opts(["Criativo", "Landing page", "Campanha", "Relatório", "Vídeo", "Outro"]) },
        { key: "responsible", label: "Responsável" },
        { key: "status", label: "Status", type: "select", options: opts(["A fazer", "Em andamento", "Em revisão", "Aprovado", "Concluído", "Cancelado"]) },
        { key: "due_date", label: "Prazo", type: "date" },
        { key: "link", label: "Link do arquivo" },
      ]}
    />
  );
}
