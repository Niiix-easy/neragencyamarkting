import { createFileRoute } from "@tanstack/react-router";
import { ResourcePage, opts } from "@/components/ner/ResourcePage";
import { StatusBadge } from "@/components/ner/PageHeader";
import { DueCell } from "@/components/ner/DueCell";
import { useOrg } from "@/lib/org";
import { useLeadOptions, useProjectOptions } from "@/lib/options";
import { brl, dateBR } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/qualidade")({
  head: () => ({ meta: [{ title: "Controle de qualidade — NER AGENCY OS" }, { name: "description", content: "Checagens de qualidade antes de cada entrega." }, { property: "og:title", content: "Controle de qualidade — NER AGENCY OS" }, { property: "og:description", content: "Checagens de qualidade antes de cada entrega." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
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
      title="Controle de qualidade" subtitle="Checagens de qualidade antes de cada entrega." table="qa_checks" canWrite={can("ops")} addLabel="Nova checagem" searchKeys={["title", "reviewer", "result"]} defaults={{ result: "Pendente" }}
      columns={[{ key: "title", label: "Item checado", render: (r) => <div><p className="font-medium">{r.title}</p><p className="text-xs text-muted-foreground">{link(r)}</p></div> },
        { key: "reviewer", label: "Revisor" },
        { key: "checked_at", label: "Data", render: (r) => dateBR(r.checked_at) },
        { key: "result", label: "Resultado", render: (r) => <StatusBadge value={r.result} /> },]}
      fields={[
        { key: "project_id", label: "Projeto", type: "select", options: projects.options },
        { key: "lead_id", label: "Lead", type: "select", options: leads.options },
        { key: "title", label: "Item checado", required: true },
        { key: "reviewer", label: "Revisor" },
        { key: "result", label: "Resultado", type: "select", options: opts(["Pendente", "Aprovado", "Reprovado", "Ajustar"]) },
        { key: "checked_at", label: "Data da checagem", type: "date" },
        { key: "notes", label: "Observações", type: "textarea" },
      ]}
    />
  );
}
