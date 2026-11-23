import { createFileRoute } from "@tanstack/react-router";
import { GoalPlanning } from "@/components/ner/GoalPlanning";

export const Route = createFileRoute("/_authenticated/metas")({
  head: () => ({ meta: [{ title: "Metas de unidades e projetos — NER AGENCY OS" }, { name: "description", content: "Defina metas mensais de receita, leads, tarefas e entregas para cada unidade e projeto." }, { property: "og:title", content: "Metas de unidades e projetos — NER AGENCY OS" }, { property: "og:description", content: "Metas mensais com progresso automático por unidade e projeto." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: GoalPlanning,
});

