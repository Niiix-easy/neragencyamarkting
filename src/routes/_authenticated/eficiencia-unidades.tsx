import { createFileRoute } from "@tanstack/react-router";
import { EfficiencyPanels } from "@/components/ner/EfficiencyPanels";
export const Route = createFileRoute("/_authenticated/eficiencia-unidades")({
  head: () => ({ meta: [{ title: "Eficiência por unidade — NER AGENCY OS" }, { name: "description", content: "Margem de lucro, custos pagos e desempenho mensal das entregas por unidade." }, { property: "og:title", content: "Eficiência por unidade — NER AGENCY OS" }, { property: "og:description", content: "Eficiência financeira e operacional com lançamentos e metas mensais." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: EfficiencyPanels,
});