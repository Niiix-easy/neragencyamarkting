import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/ner/PageHeader";
import { MonthlyCashComparison } from "@/components/ner/MonthlyCashComparison";
import { Button } from "@/components/ui/button";
import { useUnitReport } from "@/lib/unit-report-query";

export const Route = createFileRoute("/_authenticated/caixa-mensal")({
  head: () => ({ meta: [{ title: "Caixa mensal por unidade — NER AGENCY OS" }, { name: "description", content: "Compare entradas recebidas, despesas pagas e saldo mensal por unidade com o caixa previsto pelas cobranças e despesas em aberto." }, { property: "og:title", content: "Caixa mensal por unidade — NER AGENCY OS" }, { property: "og:description", content: "Saldo realizado e previsto por unidade, atualizado pelos recebimentos e pagamentos." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const q = useUnitReport();
  return <div><PageHeader title="Caixa mensal" subtitle="Entradas recebidas, saídas pagas e projeção por unidade" actions={<div className="flex flex-wrap gap-2"><Button asChild variant="outline"><Link to="/cobrancas-em-aberto">Cobranças em aberto</Link></Button><Button asChild variant="outline"><Link to="/despesas">Despesas por mês</Link></Button></div>}/>
    {q.isError ? <p role="alert">Não foi possível carregar o caixa mensal.</p> : q.isLoading ? <p role="status">Carregando caixa mensal…</p> : !q.units.length ? <p>Seu perfil não tem acesso ao caixa das unidades.</p> : <MonthlyCashComparison data={q.data} units={q.units} detailed/>}
  </div>;
}