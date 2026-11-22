import { createFileRoute, Link } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader, StatCard, StatusBadge } from "@/components/ner/PageHeader";
import { useOrg } from "@/lib/org";
import { CashPanel } from "@/components/ner/CashPanel";
import { useOrgTable } from "@/lib/db";
import { financeSummary } from "@/lib/finance";
import { STAGES } from "@/lib/pipeline";
import { brl, dateBR } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard Executivo — NER AGENCY OS" }, { name: "description", content: "Visão executiva da agência." }, { property: "og:title", content: "Dashboard Executivo — NER AGENCY OS" }, { property: "og:description", content: "Visão executiva da agência." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const o = useOrg();
  return o.isClient ? <ClientDashboard /> : <AgencyDashboard />;
}

function AgencyDashboard() {
  const { org, can, fullName } = useOrg();
  const clients = useOrgTable("clients", org?.id);
  const leads = useOrgTable("leads", org?.id);
  const opps = useOrgTable("opportunities", org?.id);
  const recs = useOrgTable("receivables", org?.id);
  const pays = useOrgTable("payables", org?.id);
  const coms = useOrgTable("commissions", org?.id);

  const active = (clients.data ?? []).filter((c) => c.status === "Ativo");
  const mrr = active.reduce((s, c) => s + Number(c.mrr), 0);
  const open = (opps.data ?? []).filter((x) => x.stage !== "Ganho" && x.stage !== "Perdido");
  const pipe = open.reduce((s, x) => s + Number(x.value), 0);
  const fin = financeSummary(recs.data ?? [], pays.data ?? [], coms.data ?? []);
  const byStage = STAGES.map((s) => ({ etapa: s.name, valor: (opps.data ?? []).filter((x) => x.stage === s.name).reduce((a, x) => a + Number(x.value), 0) }));

  return (
    <div>
      <PageHeader title={`Olá, ${fullName.split(" ")[0]}`} subtitle={`Visão executiva · ${org?.name}`} />
      <CashPanel />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="MRR da carteira" value={brl(mrr)} hint={`${active.length} clientes ativos`} />
        <StatCard label="Pipeline em aberto" value={brl(pipe)} hint={`${open.length} oportunidades`} tone="warning" />
        <StatCard label="Leads" value={String(leads.data?.length ?? 0)} hint={`${(leads.data ?? []).filter((l) => l.status === "Qualificado").length} qualificados`} tone="primary" />
        {can("finance") ? (
          <StatCard label="Resultado realizado" value={brl(fin.result)} hint={`A receber: ${brl(fin.toReceive)}`} tone={fin.result >= 0 ? "success" : "destructive"} />
        ) : (
          <StatCard label="Oportunidades ganhas" value={String((opps.data ?? []).filter((x) => x.stage === "Ganho").length)} tone="success" />
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="rounded-xl border bg-card p-5 lg:col-span-3">
          <h2 className="text-sm font-semibold">Pipeline por etapa</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byStage}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="etapa" interval={0} tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <Tooltip cursor={{ fill: "var(--muted)" }} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} formatter={(v: number) => brl(v)} />
                <Bar dataKey="valor" fill="var(--primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Clientes</h2>
            <Link to="/clientes" className="text-xs text-primary hover:underline">Ver todos</Link>
          </div>
          <ul className="mt-4 divide-y">
            {(clients.data ?? []).slice(0, 6).map((c) => (
              <li key={c.id} className="flex items-center justify-between py-2.5">
                <div><p className="text-sm font-medium">{c.name}</p><p className="text-xs text-muted-foreground">{c.segment}</p></div>
                <div className="text-right"><p className="font-mono text-sm">{brl(c.mrr)}</p><StatusBadge value={c.health} /></div>
              </li>
            ))}
            {clients.data?.length === 0 && <li className="py-6 text-center text-sm text-muted-foreground">Cadastre seu primeiro cliente.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}

function ClientDashboard() {
  const { org, fullName } = useOrg();
  const contracts = useOrgTable("contracts", org?.id);
  const recs = useOrgTable("receivables", org?.id);
  const props = useOrgTable("proposals", org?.id);
  return (
    <div>
      <PageHeader title={`Olá, ${fullName.split(" ")[0]}`} subtitle="Portal do Cliente · seus contratos, propostas e faturas." />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border bg-card p-5">
          <h2 className="text-sm font-semibold">Contratos</h2>
          <ul className="mt-3 divide-y">
            {(contracts.data ?? []).map((c) => (
              <li key={c.id} className="flex justify-between py-2.5 text-sm"><span>{c.title}</span><span className="font-mono">{brl(c.recurring_value)}/mês</span></li>
            ))}
            {contracts.data?.length === 0 && <li className="py-4 text-sm text-muted-foreground">Nenhum contrato.</li>}
          </ul>
        </div>
        <div className="rounded-xl border bg-card p-5">
          <h2 className="text-sm font-semibold">Faturas</h2>
          <ul className="mt-3 divide-y">
            {(recs.data ?? []).map((r) => (
              <li key={r.id} className="flex items-center justify-between py-2.5 text-sm">
                <div><p>{r.description}</p><p className="text-xs text-muted-foreground">Vence {dateBR(r.due_date)}</p></div>
                <div className="text-right"><p className="font-mono">{brl(r.amount)}</p><StatusBadge value={r.status} /></div>
              </li>
            ))}
            {recs.data?.length === 0 && <li className="py-4 text-sm text-muted-foreground">Nenhuma fatura.</li>}
          </ul>
        </div>
        <div className="rounded-xl border bg-card p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold">Propostas</h2>
          <ul className="mt-3 divide-y">
            {(props.data ?? []).map((p) => (
              <li key={p.id} className="flex items-center justify-between py-2.5 text-sm"><span>{p.title}</span><StatusBadge value={p.status} /></li>
            ))}
            {props.data?.length === 0 && <li className="py-4 text-sm text-muted-foreground">Nenhuma proposta.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
