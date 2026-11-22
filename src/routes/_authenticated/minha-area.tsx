import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, StatCard, StatusBadge } from "@/components/ner/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useOrgTable } from "@/lib/db";
import { useOrg } from "@/lib/org";
import { brl, dateBR } from "@/lib/format";
import { displayChargeStatus } from "@/lib/ops";

export const Route = createFileRoute("/_authenticated/minha-area")({
  head: () => ({ meta: [{ title: "Minha área — NER AGENCY OS" }, { name: "description", content: "Portal do cliente: contratos, cobranças, projetos e chamados." }, { property: "og:title", content: "Minha área — NER AGENCY OS" }, { property: "og:description", content: "Portal do cliente: contratos, cobranças, projetos e chamados." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const { org } = useOrg();
  const clientId = org?.clientId ?? null;
  const qc = useQueryClient();
  const client = useQuery({ queryKey: ["clients", "me", clientId], enabled: !!clientId, queryFn: async () => (await supabase.from("clients").select("*").eq("id", clientId!).maybeSingle()).data });
  const contracts = useOrgTable("contracts", org?.id);
  const recs = useOrgTable("receivables", org?.id);
  const projects = useOrgTable("projects", org?.id);
  const tickets = useOrgTable("tickets", org?.id);
  const [t, setT] = useState({ title: "", description: "" });
  const openTicket = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("tickets").insert({ organization_id: org!.id, client_id: clientId, title: t.title, description: t.description || null, status: "Aberto", category: "Suporte" });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Chamado aberto"); setT({ title: "", description: "" }); qc.invalidateQueries({ queryKey: ["tickets"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  const openCharges = (recs.data ?? []).filter((r) => r.status !== "Pago" && r.status !== "Cancelado");

  return (
    <div>
      <PageHeader title={`Olá, ${client.data?.contact_name ?? client.data?.name ?? "cliente"}`} subtitle={`Sua área em ${org?.name ?? ""}.`} />
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard label="Contratos ativos" value={String((contracts.data ?? []).filter((c) => c.status === "Ativo").length)} />
        <StatCard label="Em aberto" value={brl(openCharges.reduce((s, r) => s + Number(r.amount) - Number(r.paid_amount), 0))} tone="warning" />
        <StatCard label="Chamados abertos" value={String((tickets.data ?? []).filter((x) => !["Resolvido", "Fechado"].includes(x.status)).length)} tone="primary" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Box title="Cobranças">{(recs.data ?? []).map((r) => <Item key={r.id} a={r.description} b={`Venc. ${dateBR(r.due_date)} · ${brl(r.amount)}`} s={displayChargeStatus(r.status, r.due_date)} />)}</Box>
        <Box title="Projetos">{(projects.data ?? []).map((p) => <Item key={p.id} a={p.name} b={`Prazo ${dateBR(p.due_date)}`} s={p.status} />)}</Box>
        <Box title="Contratos">{(contracts.data ?? []).map((c) => <Item key={c.id} a={c.title} b={`${brl(c.value)} · ${c.recurrence ?? ""}`} s={c.status} />)}</Box>
        <Box title="Chamados">
          <form onSubmit={(e) => { e.preventDefault(); if (t.title.trim()) openTicket.mutate(); }} className="mb-3 space-y-2">
            <Input aria-label="Assunto do chamado" placeholder="Assunto" value={t.title} onChange={(e) => setT({ ...t, title: e.target.value })} />
            <Textarea aria-label="Descrição do chamado" placeholder="Descreva o que precisa" value={t.description} onChange={(e) => setT({ ...t, description: e.target.value })} />
            <Button type="submit" size="sm" variant="brand" disabled={!t.title.trim() || openTicket.isPending}><Plus /> Abrir chamado</Button>
          </form>
          {(tickets.data ?? []).map((x) => <Item key={x.id} a={x.title} b={dateBR(x.created_at)} s={x.status} />)}
        </Box>
      </div>
    </div>
  );
}

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  const empty = Array.isArray(children) && children.length === 0;
  return <section className="rounded-xl border bg-card p-4"><h2 className="mb-3 text-base font-semibold">{title}</h2>{empty ? <p className="text-sm text-muted-foreground">Nada por aqui.</p> : <div className="space-y-2">{children}</div>}</section>;
}
function Item({ a, b, s }: { a: string; b: string; s: string }) {
  return <div className="flex items-center justify-between gap-2 rounded-lg border p-2.5 text-sm"><div><p className="font-medium">{a}</p><p className="text-xs text-muted-foreground">{b}</p></div><StatusBadge value={s} /></div>;
}
