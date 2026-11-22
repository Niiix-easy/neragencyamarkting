import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ClipboardCheck } from "lucide-react";
import { PageHeader, StatCard, StatusBadge } from "@/components/ner/PageHeader";
import { LeadAiPanel } from "@/components/ner/LeadAiPanel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useOrgTable, type Row } from "@/lib/db";
import { useOrg } from "@/lib/org";
import { brl } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/qualificacao")({
  head: () => ({ meta: [{ title: "Qualificação & Planos — NER AGENCY OS" }, { name: "description", content: "Gerente revisa a qualificação dos leads e aprova o plano de ação." }, { property: "og:title", content: "Qualificação & Planos — NER AGENCY OS" }, { property: "og:description", content: "Gerente revisa a qualificação dos leads e aprova o plano de ação." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

const FILTERS = ["Todos", "Em revisão", "Aprovado", "Reprovado", "Sem plano"];

function Page() {
  const { org } = useOrg();
  const { data = [] } = useOrgTable("leads", org?.id);
  const [f, setF] = useState("Em revisão");
  const [lead, setLead] = useState<Row<"leads"> | null>(null);
  const rows = useMemo(() => data.filter((l) => f === "Todos" || l.qualification_status === f), [data, f]);
  const count = (s: string) => data.filter((l) => l.qualification_status === s).length;
  type Q = { score?: number; classification?: string; next_steps?: unknown[] } | null;

  return (
    <div>
      <LeadAiPanel lead={lead} onClose={() => setLead(null)} />
      <PageHeader title="Qualificação & Planos" subtitle="Revise a avaliação de cada lead e aprove o plano de ação." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Aguardando revisão" value={String(count("Em revisão"))} tone="warning" />
        <StatCard label="Planos aprovados" value={String(count("Aprovado"))} tone="success" />
        <StatCard label="Avaliados pela IA sem plano" value={String(data.filter((l) => l.ai_score != null && l.qualification_status === "Sem plano").length)} tone="primary" />
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((x) => (
          <button key={x} type="button" onClick={() => setF(x)} className={`rounded-full border px-3 py-1 text-xs ${f === x ? "border-primary bg-primary/15 text-primary" : "text-muted-foreground"}`}>{x}</button>
        ))}
      </div>
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Lead</TableHead><TableHead>Pontuação</TableHead><TableHead>Classificação</TableHead><TableHead>Passos</TableHead><TableHead className="text-right">Valor</TableHead><TableHead>Status</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>
            {rows.length === 0 && <TableRow><TableCell colSpan={7} className="py-10 text-center text-muted-foreground">Nenhum lead neste filtro.</TableCell></TableRow>}
            {rows.map((l) => {
              const q = (l.qualification ?? l.ai_assessment) as Q;
              return (
                <TableRow key={l.id}>
                  <TableCell><p className="font-medium">{l.name}</p><p className="text-xs text-muted-foreground">{l.company ?? "—"}</p></TableCell>
                  <TableCell className="font-mono">{q?.score ?? "—"}</TableCell>
                  <TableCell>{q?.classification ?? "—"}</TableCell>
                  <TableCell className="font-mono">{q?.next_steps?.length ?? 0}</TableCell>
                  <TableCell className="text-right font-mono">{brl(l.estimated_value)}</TableCell>
                  <TableCell><StatusBadge value={l.qualification_status} /></TableCell>
                  <TableCell className="text-right">
                    <button type="button" onClick={() => setLead(l)} className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 px-2 py-1 text-xs text-primary hover:bg-primary/10"><ClipboardCheck className="size-3.5" /> Revisar</button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
