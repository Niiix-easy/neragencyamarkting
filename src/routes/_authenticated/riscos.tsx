import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, BellRing, Clock, Snowflake, Wallet } from "lucide-react";
import { PageHeader, StatCard, StatusBadge } from "@/components/ner/PageHeader";
import { useOrgTable } from "@/lib/db";
import { useOrg } from "@/lib/org";
import { useClientOptions, useLeadOptions } from "@/lib/options";
import { brl, dateBR } from "@/lib/format";
import { displayChargeStatus, isColdLead, isLate } from "@/lib/ops";

export const Route = createFileRoute("/_authenticated/riscos")({
  head: () => ({ meta: [{ title: "Riscos & Oportunidades — NER AGENCY OS" }, { name: "description", content: "Leads frios, tarefas atrasadas e cobranças vencidas em um só lugar." }, { property: "og:title", content: "Riscos & Oportunidades — NER AGENCY OS" }, { property: "og:description", content: "Leads frios, tarefas atrasadas e cobranças vencidas em um só lugar." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const { org, can } = useOrg();
  const leads = useOrgTable("leads", org?.id);
  const tasks = useOrgTable("tasks", org?.id);
  const recs = useOrgTable("receivables", org?.id);
  const leadName = useLeadOptions();
  const clients = useClientOptions();
  const cold = (leads.data ?? []).filter((l) => isColdLead(l));
  const late = (tasks.data ?? []).filter((t) => isLate(t.status, t.due_date));
  const overdue = (recs.data ?? []).filter((r) => displayChargeStatus(r.status, r.due_date) === "Vencido");
  const overdueTotal = overdue.reduce((s, r) => s + Number(r.amount) - Number(r.paid_amount), 0);
  const coldValue = cold.reduce((s, l) => s + Number(l.estimated_value), 0);

  return (
    <div>
      <PageHeader title="Riscos & Oportunidades" subtitle="O que precisa de atenção agora nesta organização." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Leads frios" value={String(cold.length)} hint={`${brl(coldValue)} em potencial para reaquecer`} tone="primary" />
        <StatCard label="Tarefas atrasadas" value={String(late.length)} tone={late.length ? "warning" : "success"} />
        <StatCard label="Cobranças vencidas" value={brl(overdueTotal)} hint={`${overdue.length} cobrança(s)`} tone={overdue.length ? "destructive" : "success"} />
      </div>
      <p className="mb-6 flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm">
        <BellRing className="mt-0.5 size-4 shrink-0 text-warning" />
        Os alertas por e-mail serão ativados assim que um domínio de envio for configurado. Até lá, os alertas aparecem aqui.
      </p>
      <div className="grid gap-6 xl:grid-cols-3">
        <Box icon={<Snowflake className="size-4 text-primary" />} title="Leads frios (oportunidade)" empty={!cold.length}>
          {cold.map((l) => <Item key={l.id} a={l.name} b={`${l.company ?? "—"} · ${brl(l.estimated_value)}`} s={l.status} />)}
          {can("crm") && cold.length > 0 && <Link to="/qualificacao" className="text-xs text-primary hover:underline">Revisar qualificação →</Link>}
        </Box>
        <Box icon={<Clock className="size-4 text-warning" />} title="Tarefas atrasadas" empty={!late.length}>
          {late.map((t) => <Item key={t.id} a={t.title} b={`${t.responsible ?? "sem responsável"} · venceu ${dateBR(t.due_date)}${t.lead_id ? ` · ${leadName.label(t.lead_id)}` : ""}`} s={t.status} />)}
        </Box>
        <Box icon={<Wallet className="size-4 text-destructive" />} title="Cobranças vencidas (risco)" empty={!overdue.length}>
          {overdue.map((r) => <Item key={r.id} a={r.description} b={`${clients.label(r.client_id)} · venceu ${dateBR(r.due_date)} · saldo ${brl(Number(r.amount) - Number(r.paid_amount))}`} s="Vencido" />)}
          {can("finance") && overdue.length > 0 && <Link to="/pagamentos" className="text-xs text-primary hover:underline">Registrar pagamentos →</Link>}
        </Box>
      </div>
    </div>
  );
}

function Box({ icon, title, empty, children }: { icon: React.ReactNode; title: string; empty: boolean; children: React.ReactNode }) {
  return <section className="rounded-xl border bg-card p-4"><h2 className="mb-3 flex items-center gap-2 text-base font-semibold">{icon}{title}</h2>{empty ? <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><AlertTriangle className="size-3.5" />Nada pendente.</p> : <div className="space-y-2">{children}</div>}</section>;
}
function Item({ a, b, s }: { a: string; b: string; s: string }) {
  return <div className="flex items-center justify-between gap-2 rounded-lg border p-2.5 text-sm"><div className="min-w-0"><p className="truncate font-medium">{a}</p><p className="text-xs text-muted-foreground">{b}</p></div><StatusBadge value={s} /></div>;
}
