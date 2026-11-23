import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ResourcePage, opts } from "@/components/ner/ResourcePage";
import { StatCard, StatusBadge } from "@/components/ner/PageHeader";
import { PlannedPerformance } from "@/components/ner/PlannedPerformance";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useOrg } from "@/lib/org";
import { useUnitReport } from "@/lib/unit-report-query";
import { useLiveTables } from "@/lib/live";
import { plannedPerformance } from "@/lib/financial-planning";
import { brl, dateBR } from "@/lib/format";
import type { Row } from "@/lib/db";

export const Route = createFileRoute("/_authenticated/planejamento-despesas")({
  head: () => ({ meta: [
    { title: "Planejamento de despesas — NER AGENCY OS" },
    { name: "description", content: "Despesas previstas por unidade, categoria e vencimento, comparadas com os custos pagos." },
    { property: "og:title", content: "Planejamento de despesas — NER AGENCY OS" },
    { property: "og:description", content: "Despesas detalhadas integradas à previsão do P&L e ao desempenho mensal." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Page,
});

function Page() {
  const o = useOrg();
  const q = useUnitReport();
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [category, setCategory] = useState("all");
  useLiveTables(["expense_plans", "financial_plans"], o.org?.id);
  const units = q.units.filter(u => u.id === o.org?.id);
  const row = plannedPerformance(month.slice(0, 4), units, q.data).find(r => r.month === month);
  if (!o.can("finance")) return <p>Seu perfil não tem acesso ao planejamento de despesas.</p>;
  return <div>
    <div className="mb-6 flex flex-wrap items-end gap-3">
      <div className="space-y-1"><Label>Unidade</Label><Select value={o.org?.id ?? ""} onValueChange={o.setOrgId}><SelectTrigger aria-label="Unidade das despesas previstas" className="w-56"><SelectValue/></SelectTrigger><SelectContent>{q.units.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent></Select></div>
      <div className="space-y-1"><Label htmlFor="expense-plan-month">Mês do vencimento</Label><Input id="expense-plan-month" type="month" value={month} onChange={e => { if (e.target.value) setMonth(e.target.value); }} className="w-44"/></div>
      <div className="space-y-1"><Label>Categoria</Label><Select value={category} onValueChange={setCategory}><SelectTrigger aria-label="Filtrar categoria prevista" className="w-44"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">Todas</SelectItem>{categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
    </div>
    {q.isError ? <p role="alert">Não foi possível carregar a comparação financeira.</p> : q.isLoading ? <p role="status">Carregando comparação…</p> : <div className="mb-6 grid gap-4 sm:grid-cols-3">
      <StatCard label="Despesas detalhadas" value={brl(row?.itemizedCosts ?? 0)}/>
      <StatCard label="Custos previstos totais" value={row?.plannedCosts == null ? "Sem plano" : brl(row.plannedCosts)} tone="warning"/>
      <StatCard label="Custos pagos no mês" value={row?.future ? "—" : brl(row?.costs ?? 0)}/>
    </div>}
    <ResourcePage key={`${o.org?.id}-${month}`} title="Planejamento de despesas" subtitle={`${o.org?.name ?? ""} · ${month} · Despesas adicionais aos custos-base`} table="expense_plans" canWrite={o.can("finance.write")} addLabel="Nova despesa prevista" defaults={{ status: "Planejado", category: "Outros", due_date: `${month}-01` }} searchKeys={["description", "category"]}
      filterRows={rows => rows.filter(r => String(r["due_date"]).slice(0, 7) === month && (category === "all" || r["category"] === category))}
      columns={[
        { key: "description", label: "Despesa" }, { key: "category", label: "Categoria" },
        { key: "due_date", label: "Vencimento", render: (r: Row<"expense_plans">) => dateBR(r.due_date) },
        { key: "amount", label: "Valor previsto", render: (r: Row<"expense_plans">) => brl(r.amount), className: "whitespace-nowrap font-mono" },
        { key: "status", label: "Situação", render: (r: Row<"expense_plans">) => <StatusBadge value={r.status}/> },
      ]}
      fields={[
        { key: "description", label: "Descrição", required: true },
        { key: "category", label: "Categoria", type: "select", options: opts(categories), required: true },
        { key: "amount", label: "Valor previsto (R$)", type: "number", required: true },
        { key: "due_date", label: "Vencimento", type: "date", required: true },
        { key: "status", label: "Situação", type: "select", options: opts(["Planejado", "Cancelado"]), required: true },
      ]}/>
    <div className="mt-6 flex flex-wrap gap-2"><Button asChild variant="outline"><Link to="/planejamento">Planejamento mensal</Link></Button><Button asChild variant="outline"><Link to="/lancamentos">Lançamentos</Link></Button></div>
    {!q.isError && !q.isLoading && <PlannedPerformance data={q.data} units={units} month={month}/>}
  </div>;
}
const categories = ["Infraestrutura", "Produção", "Mídia", "Pessoal", "Software", "Impostos", "Outros"];