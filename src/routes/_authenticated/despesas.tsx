import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageHeader, StatCard } from "@/components/ner/PageHeader";
import { MonthlyFilters } from "@/components/ner/MonthlyFilters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useUnitReport } from "@/lib/unit-report-query";
import { expenseAlerts } from "@/lib/alerts";
import { entryAmount } from "@/lib/entry";
import { brl } from "@/lib/format";
import type { Row } from "@/lib/db";

export const Route = createFileRoute("/_authenticated/despesas")({
  head: () => ({ meta: [{ title: "Despesas por mês — NER AGENCY OS" }, { name: "description", content: "Despesas mensais por categoria, vencimento e status; pagamentos atualizam P&L e fluxo de caixa." }, { property: "og:title", content: "Despesas por mês — NER AGENCY OS" }, { property: "og:description", content: "Controle de despesas por unidade e categoria." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});
function Page() {
  const q = useUnitReport();
  const qc = useQueryClient();
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [unit, setUnit] = useState("all");
  const [pay, setPay] = useState<{ row: Row<"payables">; amount: string; paid_at: string } | null>(null);
  const today = new Date().toISOString().slice(0, 10);
  const names = Object.fromEntries(q.units.map(u => [u.id, u.name]));
  const rows = q.data.payables.filter(p => names[p.organization_id] && (unit === "all" || p.organization_id === unit) && (p.due_date ?? p.created_at).slice(0, 7) === month).sort((a, b) => (a.due_date ?? "").localeCompare(b.due_date ?? ""));
  const open = (p: Row<"payables">) => Math.max(0, Number(p.amount) - Number(p.paid_amount));
  const warnings = q.units.filter(u => unit === "all" || u.id === unit).flatMap(u => expenseAlerts(q.data.payables, u.id, today));
  const cats = Object.entries(rows.reduce<Record<string, number>>((acc, p) => { const c = p.category || "Sem categoria"; acc[c] = (acc[c] ?? 0) + Number(p.amount); return acc; }, {})).sort((a, b) => b[1] - a[1]);
  const mutation = useMutation({
    mutationFn: async () => { if (!pay) throw new Error("Selecione uma despesa"); const amount = entryAmount(pay.amount); if (amount > open(pay.row)) throw new Error("Valor acima do saldo em aberto"); const { error } = await supabase.from("payable_payments").insert({ organization_id: pay.row.organization_id, payable_id: pay.row.id, amount, paid_at: pay.paid_at }); if (error) throw error; },
    onSuccess: () => { toast.success("Pagamento registrado — P&L e caixa atualizados"); setPay(null); void qc.invalidateQueries({ queryKey: ["unit-report"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  if (!q.units.length) return <p>Seu perfil não tem acesso às despesas.</p>;
  return <div>
    <PageHeader title="Despesas por mês" subtitle="Pelo mês de vencimento · pagar aqui atualiza P&L e fluxo de caixa" actions={<MonthlyFilters month={month} onMonth={setMonth} unit={unit} onUnit={setUnit} units={q.units}/>}/>
    {q.isError ? <p role="alert">Não foi possível carregar as despesas.</p> : q.isLoading ? <p role="status">Carregando despesas…</p> : <>
      <div className="grid gap-4 sm:grid-cols-3"><StatCard label="Total do mês" value={brl(rows.reduce((s, p) => s + Number(p.amount), 0))}/><StatCard label="Pago" value={brl(rows.reduce((s, p) => s + Number(p.paid_amount), 0))} tone="success"/><StatCard label="Em aberto" value={brl(rows.reduce((s, p) => s + open(p), 0))} tone="warning"/></div>
      <section aria-label="Alertas de vencimento" className="mt-8 border-t pt-5"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">Alertas de vencimento</h2><Button asChild variant="outline" size="sm"><Link to="/alertas">Todos os alertas</Link></Button></div><ul className="mt-3 space-y-2">{warnings.length ? warnings.map(a => <li key={a.row.id} className={`flex flex-wrap justify-between gap-2 text-sm ${a.daysLeft <= 0 ? "text-destructive" : "text-warning"}`}><span>{names[a.row.organization_id]} · {a.row.supplier} · {a.row.description}</span><span>{a.level} · {a.row.due_date?.split("-").reverse().join("/")} · {brl(a.remaining)}</span></li>) : <li className="text-sm text-muted-foreground">Nenhuma despesa vencida ou a vencer nos próximos 7 dias.</li>}</ul></section>
      <section className="mt-8"><h2 className="mb-3 text-lg font-semibold">Por categoria</h2><div className="flex flex-wrap gap-2">{cats.length ? cats.map(([c, v]) => <Badge key={c} variant="secondary" className="font-normal">{c}: <span className="ml-1 font-mono">{brl(v)}</span></Badge>) : <p className="text-sm text-muted-foreground">Sem despesas neste mês.</p>}</div></section>
      <section className="mt-8"><Table><TableHeader><TableRow>{["Unidade","Fornecedor","Descrição","Categoria","Vencimento","Valor","Em aberto","Status",""].map(h => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>
        {rows.map(p => { const late = open(p) > 0 && !!p.due_date && p.due_date < today; return <TableRow key={p.id}><TableCell>{names[p.organization_id]}</TableCell><TableCell className="min-w-32">{p.supplier}</TableCell><TableCell className="min-w-40">{p.description ?? "—"}</TableCell><TableCell>{p.category ?? "—"}</TableCell><TableCell className={`whitespace-nowrap ${late ? "text-destructive" : ""}`}>{p.due_date ? p.due_date.split("-").reverse().join("/") : "—"}</TableCell><TableCell className="whitespace-nowrap font-mono">{brl(Number(p.amount))}</TableCell><TableCell className="whitespace-nowrap font-mono">{brl(open(p))}</TableCell><TableCell><Badge variant={late ? "destructive" : p.status === "Pago" ? "default" : "secondary"}>{late ? "Vencida" : p.status}</Badge></TableCell><TableCell>{open(p) > 0 && <Button size="sm" onClick={() => setPay({ row: p, amount: String(open(p)), paid_at: today })}>Pagar</Button>}</TableCell></TableRow>; })}
      </TableBody></Table></section>
      <div className="mt-6 flex flex-wrap gap-2"><Button asChild variant="outline"><Link to="/lancamentos">Novo lançamento</Link></Button><Button asChild variant="outline"><Link to="/fluxo-de-caixa">Fluxo de caixa</Link></Button></div>
    </>}
    <Dialog open={!!pay} onOpenChange={o => !o && setPay(null)}><DialogContent><DialogHeader><DialogTitle>Registrar pagamento</DialogTitle></DialogHeader>{pay && <form className="grid gap-4" onSubmit={e => { e.preventDefault(); mutation.mutate(); }}>
      <p className="text-sm text-muted-foreground">{pay.row.supplier} · {pay.row.description}</p>
      <div className="grid gap-2"><Label htmlFor="pv">Valor pago</Label><Input id="pv" inputMode="decimal" value={pay.amount} onChange={e => setPay({ ...pay, amount: e.target.value })} required/></div>
      <div className="grid gap-2"><Label htmlFor="pd">Data</Label><Input id="pd" type="date" value={pay.paid_at} onChange={e => setPay({ ...pay, paid_at: e.target.value })} required/></div>
      <Button type="submit" disabled={mutation.isPending}>Confirmar</Button></form>}</DialogContent></Dialog>
  </div>;
}
