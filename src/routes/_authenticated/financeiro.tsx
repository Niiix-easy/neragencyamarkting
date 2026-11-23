import { createFileRoute } from "@tanstack/react-router";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader, StatCard, StatusBadge } from "@/components/ner/PageHeader";
import { ResourcePage, opts } from "@/components/ner/ResourcePage";
import { useOrg } from "@/lib/org";
import { useOrgTable } from "@/lib/db";
import { useClientOptions } from "@/lib/options";
import { financeSummary } from "@/lib/finance";
import { brl, dateBR } from "@/lib/format";
import { FinanceExport } from "@/components/ner/FinanceExport";
import { useLiveTables } from "@/lib/live";
import { ProjectBalances } from "@/components/ner/ProjectBalances";
import { MonthlyFinancePlanning } from "@/components/ner/MonthlyFinancePlanning";

export const Route = createFileRoute("/_authenticated/financeiro")({
  head: () => ({ meta: [{ title: "Financeiro & P&L — NER AGENCY OS" }, { name: "description", content: "Recebíveis, pagáveis, comissões e resultado." }, { property: "og:title", content: "Financeiro & P&L — NER AGENCY OS" }, { property: "og:description", content: "Recebíveis, pagáveis, comissões e resultado." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const { org, can } = useOrg();
  const recs = useOrgTable("receivables", org?.id);
  const pays = useOrgTable("payables", org?.id);
  const coms = useOrgTable("commissions", org?.id);
  const clients = useClientOptions();
  useLiveTables(["receivables", "payables", "payments", "payable_payments"], org?.id);
  const w = can("finance.write");
  const s = financeSummary(recs.data ?? [], pays.data ?? [], coms.data ?? []);
  if (!can("finance")) return <p className="text-sm text-muted-foreground">Seu perfil não tem acesso ao financeiro.</p>;

  return (
    <div>
      <PageHeader title="Financeiro & P&L" subtitle="Resultado da operação com base nos lançamentos." actions={<FinanceExport />} />
      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Recebido" value={brl(s.received)} tone="success" />
        <StatCard label="A receber" value={brl(s.toReceive)} hint={s.overdue ? `${brl(s.overdue)} em atraso` : "Nada em atraso"} tone={s.overdue ? "warning" : "primary"} />
        <StatCard label="A pagar" value={brl(s.toPay)} tone="destructive" />
        <StatCard label="Resultado realizado" value={brl(s.result)} hint={`Previsto: ${brl(s.forecast)}`} tone={s.result >= 0 ? "success" : "destructive"} />
      </div>
      <ProjectBalances />
      <MonthlyFinancePlanning />
      <Tabs defaultValue="rec">
        <TabsList>
          <TabsTrigger value="rec">Recebíveis</TabsTrigger>
          {!!pays.data && <TabsTrigger value="pay">Pagáveis</TabsTrigger>}
          <TabsTrigger value="com">Comissões</TabsTrigger>
        </TabsList>
        <TabsContent value="rec" className="mt-6">
          <ResourcePage
            title="Recebíveis" table="receivables" canWrite={w} addLabel="Novo recebível" searchKeys={["description", "payment_ref"]}
            defaults={{ status: "Pendente" }}
            columns={[
              { key: "description", label: "Descrição", render: (r) => <div><p className="font-medium">{r.description}</p><p className="text-xs text-muted-foreground">{clients.label(r.client_id)}</p></div> },
              { key: "due_date", label: "Vencimento", render: (r) => dateBR(r.due_date) },
              { key: "amount", label: "Valor", className: "text-right font-mono", render: (r) => brl(r.amount) },
              { key: "paid_amount", label: "Pago", className: "text-right font-mono", render: (r) => brl(r.paid_amount) },
              { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
            ]}
            fields={[
              { key: "description", label: "Descrição", required: true },
              { key: "client_id", label: "Cliente", type: "select", options: clients.options },
              { key: "amount", label: "Valor (R$)", type: "number", required: true },
              { key: "paid_amount", label: "Valor pago (R$)", type: "number" },
              { key: "due_date", label: "Vencimento", type: "date" },
              { key: "status", label: "Status", type: "select", options: opts(["Pendente", "Pago", "Atrasado", "Cancelado"]) },
              { key: "payment_method", label: "Forma de pagamento", type: "select", options: opts(["PIX / Transferência", "Boleto", "Cartão", "Stripe"]) },
              { key: "payment_ref", label: "Referência" },
              { key: "media_budget", label: "Verba de mídia (R$)", type: "number" },
            ]}
          />
        </TabsContent>
        <TabsContent value="pay" className="mt-6">
          <ResourcePage
            title="Pagáveis" table="payables" canWrite={w} addLabel="Nova conta a pagar" searchKeys={["supplier", "description", "category"]}
            defaults={{ status: "Pendente" }}
            columns={[
              { key: "supplier", label: "Fornecedor", render: (r) => <div><p className="font-medium">{r.supplier}</p><p className="text-xs text-muted-foreground">{r.description}</p></div> },
              { key: "category", label: "Categoria" },
              { key: "due_date", label: "Vencimento", render: (r) => dateBR(r.due_date) },
              { key: "amount", label: "Valor", className: "text-right font-mono", render: (r) => brl(r.amount) },
              { key: "paid_amount", label: "Pago", className: "text-right font-mono", render: (r) => brl(r.paid_amount) },
              { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
            ]}
            fields={[
              { key: "supplier", label: "Fornecedor", required: true },
              { key: "description", label: "Descrição" },
              { key: "category", label: "Categoria", type: "select", options: opts(["Infraestrutura", "Produção", "Mídia", "Pessoal", "Software", "Impostos", "Outros"]) },
              { key: "amount", label: "Valor (R$)", type: "number", required: true },
              { key: "due_date", label: "Vencimento", type: "date" },
              { key: "status", label: "Status", type: "select", options: opts(["Pendente", "Cancelado"]) },
            ]}
          />
          <p className="mt-2 text-xs text-muted-foreground">Para quitar uma conta, registre o pagamento em Contas a pagar.</p>
        </TabsContent>
        <TabsContent value="com" className="mt-6">
          <ResourcePage
            title="Comissões" table="commissions" canWrite={w} addLabel="Nova comissão" searchKeys={["responsible", "client_name"]}
            defaults={{ status: "Pendente" }}
            transform={(v) => ({ ...v, commission_value: Math.round(Number(v.base_amount) * Number(v.percentage)) / 100 })}
            columns={[
              { key: "responsible", label: "Responsável" },
              { key: "client_name", label: "Cliente" },
              { key: "base_amount", label: "Base", className: "text-right font-mono", render: (r) => brl(r.base_amount) },
              { key: "percentage", label: "%", className: "text-right font-mono", render: (r) => `${r.percentage}%` },
              { key: "commission_value", label: "Comissão", className: "text-right font-mono", render: (r) => brl(r.commission_value) },
              { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
            ]}
            fields={[
              { key: "responsible", label: "Responsável", required: true },
              { key: "client_name", label: "Cliente" },
              { key: "base_amount", label: "Base (R$)", type: "number" },
              { key: "percentage", label: "Percentual (%)", type: "number" },
              { key: "status", label: "Status", type: "select", options: opts(["Pendente", "Disponível", "Pago", "Cancelado"]) },
            ]}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
