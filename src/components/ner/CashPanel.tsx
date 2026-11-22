import { Link } from "@tanstack/react-router";
import { StatCard } from "@/components/ner/PageHeader";
import { useUnitReport } from "@/lib/unit-report-query";
import { cashProjection } from "@/lib/cash-projection";
import { openExpenses } from "@/lib/cash-obligations";
import { brl } from "@/lib/format";
import { MonthlyCashComparison } from "./MonthlyCashComparison";

/** Painel de caixa: saldo atual e entradas/saídas do mês por unidade (Realtime via useUnitReport). */
export function CashPanel() {
  const q = useUnitReport();
  if (!q.units.length || q.isLoading || q.isError) return null;
  const today = new Date().toISOString().slice(0, 10);
  const now = today.slice(0, 7);
  const year = now.slice(0, 4), m = Number(now.slice(5)) - 1;
  const per = q.units.map(u => ({ ...u, expenses: openExpenses(u.id, q.data.payables), row: cashProjection(year, [u.id], q.data.payments, q.data.payable_payments, q.data.receivables, q.data.payables, today)[m] }));
  const total = per.reduce((s, u) => s + (u.row?.closing ?? 0), 0);
  const open = q.data.receivables.reduce((s, r) => s + Math.max(0, Number(r.amount) - Number(r.paid_amount)), 0);
  return <section aria-label="Painel de caixa" className="mb-8 border-t pt-5">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">Caixa agora</h2><div className="flex flex-wrap gap-3 text-sm"><Link className="text-primary hover:underline" to="/caixa-mensal">Caixa mensal</Link><Link className="text-primary hover:underline" to="/fluxo-de-caixa">Fluxo de caixa</Link><Link className="text-primary hover:underline" to="/cobrancas-em-aberto">Cobranças em aberto</Link></div></div>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><StatCard label="Saldo atual em caixa" value={brl(total)} tone={total >= 0 ? "success" : "destructive"}/><StatCard label="A receber em aberto" value={brl(open)} tone="warning"/><StatCard label="Despesas em aberto" value={brl(per.reduce((s, u) => s + u.expenses, 0))} tone="warning"/></div>
    <div className="mt-4 grid gap-4 lg:grid-cols-2">{per.map(u => <article key={u.id} aria-label={`Caixa ${u.name}`} className="min-w-0 rounded-md border p-4"><h3 className="font-medium">{u.name}</h3><dl className="mt-2 grid grid-cols-2 gap-4 text-sm"><div><dt className="text-muted-foreground">Entradas no mês</dt><dd className="break-words font-mono text-success">{brl(u.row?.inflow ?? 0)}</dd></div><div><dt className="text-muted-foreground">Saídas pagas no mês</dt><dd className="break-words font-mono text-destructive">{brl(u.row?.outflow ?? 0)}</dd></div><div><dt className="text-muted-foreground">Saldo</dt><dd className="break-words font-mono font-semibold">{brl(u.row?.closing ?? 0)}</dd></div><div><dt className="text-muted-foreground">Despesas em aberto</dt><dd className="break-words font-mono text-warning">{brl(u.expenses)}</dd></div></dl></article>)}</div>
    <MonthlyCashComparison data={q.data} units={q.units}/>
  </section>;
}
