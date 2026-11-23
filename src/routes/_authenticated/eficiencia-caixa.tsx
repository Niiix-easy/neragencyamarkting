import { createFileRoute } from "@tanstack/react-router";
import { EfficiencyPanels } from "@/components/ner/EfficiencyPanels";
export const Route = createFileRoute("/_authenticated/eficiencia-caixa")({
  head: () => ({ meta: [{ title: "Eficiência do caixa — NER AGENCY OS" }, { name: "description", content: "Prazos médios de recebimento e pagamento e impacto das obrigações nos saldos por unidade." }, { property: "og:title", content: "Eficiência do caixa — NER AGENCY OS" }, { property: "og:description", content: "Ciclo dos pagamentos e capital em aberto com dados do caixa mensal." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <EfficiencyPanels cash/>,
});