import { createFileRoute } from "@tanstack/react-router";
import { ResourcePage, opts } from "@/components/ner/ResourcePage";
import { StatusBadge } from "@/components/ner/PageHeader";
import { brl } from "@/lib/format";
import { useOrg } from "@/lib/org";

export const Route = createFileRoute("/_authenticated/clientes")({
  head: () => ({ meta: [{ title: "Clientes — NER AGENCY OS" }, { name: "description", content: "Gestão de clientes da agência." }, { property: "og:title", content: "Clientes — NER AGENCY OS" }, { property: "og:description", content: "Gestão de clientes da agência." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const { can } = useOrg();
  if (!can("clients")) return <p role="alert">Sem acesso aos clientes desta unidade.</p>;
  return (
    <ResourcePage
      title="Gestão de Clientes"
      subtitle="Carteira ativa, MRR e saúde de cada conta."
      table="clients"
      canWrite={can("clients.write")}
      addLabel="Novo cliente"
      searchKeys={["name", "legal_name", "document", "email", "segment"]}
      defaults={{ status: "Ativo", health: "Bom" }}
      columns={[
        { key: "name", label: "Cliente", render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-muted-foreground">{r.legal_name}</p></div> },
        { key: "segment", label: "Segmento" },
        { key: "manager", label: "Responsável" },
        { key: "mrr", label: "MRR", className: "text-right font-mono", render: (r) => brl(r.mrr) },
        { key: "health", label: "Saúde", render: (r) => <StatusBadge value={r.health} /> },
        { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
      ]}
      fields={[
        { key: "name", label: "Nome", required: true },
        { key: "legal_name", label: "Razão social" },
        { key: "document", label: "CNPJ/CPF" },
        { key: "email", label: "E-mail", type: "email" },
        { key: "phone", label: "Telefone" },
        { key: "website", label: "Site" },
        { key: "segment", label: "Segmento" },
        { key: "category", label: "Porte", type: "select", options: opts(["Microempresa", "Pequena Empresa", "Média Empresa", "Grande Empresa"]) },
        { key: "manager", label: "Responsável" },
        { key: "mrr", label: "MRR (R$)", type: "number" },
        { key: "health", label: "Saúde", type: "select", options: opts(["Excelente", "Bom", "Atenção", "Crítico"]) },
        { key: "status", label: "Status", type: "select", options: opts(["Ativo", "Em Onboarding", "Pausado", "Inativo"]) },
      ]}
    />
  );
}
