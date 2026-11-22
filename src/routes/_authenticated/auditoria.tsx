import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/ner/PageHeader";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useOrg } from "@/lib/org";
import { useOrgTable } from "@/lib/db";

export const Route = createFileRoute("/_authenticated/auditoria")({
  head: () => ({ meta: [{ title: "Auditoria — NER AGENCY OS" }, { name: "description", content: "Registro de alterações." }, { property: "og:title", content: "Auditoria — NER AGENCY OS" }, { property: "og:description", content: "Registro de alterações." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const { org } = useOrg();
  const { data = [], isLoading } = useOrgTable("audit_logs", org?.id);
  return (
    <div>
      <PageHeader title="Logs de Auditoria" subtitle="Toda criação, edição e exclusão é registrada automaticamente." />
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Quando</TableHead><TableHead>Ação</TableHead><TableHead>Registro</TableHead></TableRow></TableHeader>
          <TableBody>
            {isLoading && <TableRow><TableCell colSpan={3} className="py-8 text-center text-muted-foreground">Carregando…</TableCell></TableRow>}
            {!isLoading && data.length === 0 && <TableRow><TableCell colSpan={3} className="py-8 text-center text-muted-foreground">Nenhuma alteração registrada ainda.</TableCell></TableRow>}
            {data.slice(0, 300).map((l) => (
              <TableRow key={l.id}>
                <TableCell className="font-mono text-xs">{new Date(l.created_at).toLocaleString("pt-BR")}</TableCell>
                <TableCell className="font-mono text-xs text-primary">{l.action}</TableCell>
                <TableCell>{(l.metadata as { name?: string })?.name ?? l.resource_id}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
