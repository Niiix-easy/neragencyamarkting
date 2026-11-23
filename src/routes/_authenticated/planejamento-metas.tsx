import { createFileRoute } from "@tanstack/react-router";
import { GoalPlanning } from "@/components/ner/GoalPlanning";

export const Route = createFileRoute("/_authenticated/planejamento-metas")({
  head: () => ({ meta: [
    { title: "Planejamento de metas por unidade — NER AGENCY OS" },
    { name: "description", content: "Planeje metas mensais das unidades e projetos com orçamento, tarefas e entregas." },
    { property: "og:title", content: "Planejamento de metas por unidade — NER AGENCY OS" },
    { property: "og:description", content: "Metas de receita, leads, tarefas e entregas integradas ao P&L e aos alertas." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Page,
});
function Page() { return <GoalPlanning planning/>; }