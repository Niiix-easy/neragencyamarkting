import { createFileRoute } from "@tanstack/react-router";
import { ResourcePage, opts } from "@/components/ner/ResourcePage";
import { StatusBadge } from "@/components/ner/PageHeader";
import { DueCell } from "@/components/ner/DueCell";
import { useOrg } from "@/lib/org";
import { useLeadOptions, useProjectOptions } from "@/lib/options";
import { brl, dateBR } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/briefings")({
  head: () => ({ meta: [{ title: "Briefings — NER AGENCY OS" }, { name: "description", content: "Objetivo, público e canais de cada projeto ou lead." }, { property: "og:title", content: "Briefings — NER AGENCY OS" }, { property: "og:description", content: "Objetivo, público e canais de cada projeto ou lead." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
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
      title="Briefings" subtitle="Objetivo, público e canais de cada projeto ou lead." table="briefings" canWrite={can("ops")} addLabel="Novo briefing" searchKeys={["title", "objective", "status"]} defaults={{ status: "Rascunho" }}
      columns={[{ key: "title", label: "Briefing", render: (r) => <div><p className="font-medium">{r.title}</p><p className="text-xs text-muted-foreground">{link(r)}</p></div> },
        { key: "objective", label: "Objetivo", className: "max-w-xs truncate" },
        { key: "due_date", label: "Prazo", render: (r) => <DueCell status={r.status} due={r.due_date} /> },
        { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },]}
      fields={[
        { key: "project_id", label: "Projeto", type: "select", options: projects.options },
        { key: "lead_id", label: "Lead", type: "select", options: leads.options },
        { key: "title", label: "Título", required: true },
        { key: "objective", label: "Objetivo", type: "textarea" },
        { key: "audience", label: "Público-alvo", type: "textarea" },
        { key: "channels", label: "Canais" },
        { key: "references_text", label: "Referências", type: "textarea" },
        { key: "status", label: "Status", type: "select", options: opts(["Rascunho", "Em revisão", "Aprovado", "Concluído"]) },
        { key: "due_date", label: "Prazo", type: "date" },
      ]}
    />
  );
}
