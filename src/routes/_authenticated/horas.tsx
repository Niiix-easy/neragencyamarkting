import { createFileRoute } from "@tanstack/react-router";
import { ResourcePage, opts } from "@/components/ner/ResourcePage";
import { StatusBadge } from "@/components/ner/PageHeader";
import { DueCell } from "@/components/ner/DueCell";
import { useOrg } from "@/lib/org";
import { useLeadOptions, useProjectOptions } from "@/lib/options";
import { brl, dateBR } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/horas")({
  head: () => ({ meta: [{ title: "Horas — NER AGENCY OS" }, { name: "description", content: "Horas trabalhadas por projeto e lead, com custo." }, { property: "og:title", content: "Horas — NER AGENCY OS" }, { property: "og:description", content: "Horas trabalhadas por projeto e lead, com custo." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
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
      title="Horas" subtitle="Horas trabalhadas por projeto e lead, com custo." table="time_entries" canWrite={can("ops")} addLabel="Lançar horas" searchKeys={["person", "description"]} defaults={{}}
      columns={[{ key: "work_date", label: "Data", render: (r) => dateBR(r.work_date) },
        { key: "person", label: "Pessoa", render: (r) => <div><p className="font-medium">{r.person}</p><p className="text-xs text-muted-foreground">{link(r)}</p></div> },
        { key: "description", label: "Atividade" },
        { key: "hours", label: "Horas", className: "text-right font-mono" },
        { key: "cost", label: "Custo", className: "text-right font-mono", render: (r) => brl(Number(r.hours) * Number(r.hourly_rate)) },]}
      fields={[
        { key: "project_id", label: "Projeto", type: "select", options: projects.options },
        { key: "lead_id", label: "Lead", type: "select", options: leads.options },
        { key: "person", label: "Pessoa", required: true },
        { key: "work_date", label: "Data", type: "date", required: true },
        { key: "hours", label: "Horas", type: "number", required: true },
        { key: "hourly_rate", label: "Valor/hora (R$)", type: "number" },
        { key: "description", label: "Atividade" },
      ]}
    />
  );
}
