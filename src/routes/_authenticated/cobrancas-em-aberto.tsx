import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageHeader, StatCard } from "@/components/ner/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useUnitReport } from "@/lib/unit-report-query";
import { brl } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/cobrancas-em-aberto")({
  head: () => ({ meta: [{ title: "Cobranças em aberto — NER AGENCY OS" }, { name: "description", content: "Cobranças a receber por unidade com vencimento, valor e status; recebimentos atualizam o fluxo de caixa." }, { property: "og:title", content: "Cobranças em aberto — NER AGENCY OS" }, { property: "og:description", content: "Acompanhe e receba cobranças em aberto por unidade." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});
type Open = { id: string; organization_id: string; description: string; amount: number; paid_amount: number; due_date: string | null; status: string };
function Page() {
  const q = useUnitReport();
  const qc = useQueryClient();
  const [unit, setUnit] = useState("all");
  const [pay, setPay] = useState<{ rec: Open; amount: string; paid_at: string } | null>(null);
  const today = new Date().toISOString().slice(0, 10);
  const names = Object.fromEntries(q.units.map(u => [u.id, u.name]));
  const rows = (q.data.receivables as Open[]).filter(r => r.status !== "Pago" && r.status !== "Cancelado" && Number(r.amount) - Number(r.paid_amount) > 0 && (unit === "all" || r.organization_id === unit) && names[r.organization_id]).sort((a, b) => (a.due_date ?? "9").localeCompare(b.due_date ?? "9"));
  const open = (r: Open) => Number(r.amount) - Number(r.paid_amount);
  const late = rows.filter(r => r.due_date && r.due_date < today);
  const receive = useMutation({
    mutationFn: async () => { const { error } = await supabase.from("payments").insert({ organization_id: pay!.rec.organization_id, receivable_id: pay!.rec.id, amount: Number(pay!.amount.replace(",", ".")), paid_at: pay!.paid_at }); if (error) throw error; },
    onSuccess: () => { toast.success("Recebimento registrado — fluxo de caixa atualizado"); setPay(null); qc.invalidateQueries({ queryKey: ["unit-report"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  if (!q.units.length) return <p>Seu perfil não tem acesso às cobranças.</p>;
  return <div>
    <PageHeader title="Cobranças em aberto" subtitle="Valores a receber por unidade · receber aqui atualiza o fluxo de caixa" actions={<Select value={unit} onValueChange={setUnit}><SelectTrigger aria-label="Unidade" className="w-44"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">Todas as unidades</SelectItem>{q.units.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent></Select>}/>
    {q.isError ? <p role="alert">Não foi possível carregar as cobranças.</p> : q.isLoading ? <p role="status">Carregando cobranças…</p> : <>
      <div className="grid gap-4 sm:grid-cols-3"><StatCard label="Total em aberto" value={brl(rows.reduce((s, r) => s + open(r), 0))} tone="warning"/><StatCard label="Vencidas" value={`${late.length} · ${brl(late.reduce((s, r) => s + open(r), 0))}`} tone="destructive"/><StatCard label="Cobranças" value={String(rows.length)}/></div>
      <section className="mt-8"><Table><TableHeader><TableRow>{["Unidade","Descrição","Vencimento","Valor","Em aberto","Status",""].map(h => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>
        {rows.length === 0 && <TableRow><TableCell colSpan={7} className="text-muted-foreground">Nenhuma cobrança em aberto.</TableCell></TableRow>}
        {rows.map(r => { const overdue = r.due_date !== null && r.due_date < today; return <TableRow key={r.id}><TableCell className="min-w-32">{names[r.organization_id]}</TableCell><TableCell className="min-w-48">{r.description}</TableCell><TableCell className={`whitespace-nowrap ${overdue ? "text-destructive" : ""}`}>{r.due_date ? r.due_date.split("-").reverse().join("/") : "—"}</TableCell><TableCell className="whitespace-nowrap font-mono">{brl(Number(r.amount))}</TableCell><TableCell className="whitespace-nowrap font-mono">{brl(open(r))}</TableCell><TableCell><Badge variant={overdue ? "destructive" : "secondary"}>{overdue ? "Vencida" : r.status}</Badge></TableCell><TableCell><Button size="sm" onClick={() => setPay({ rec: r, amount: String(open(r)), paid_at: today })}>Receber</Button></TableCell></TableRow>; })}
      </TableBody></Table></section>
      <div className="mt-6 flex gap-2"><Button asChild variant="outline"><Link to="/fluxo-de-caixa">Fluxo de caixa</Link></Button><Button asChild variant="outline"><Link to="/receita">Receita & P&L</Link></Button></div>
    </>}
    <Dialog open={!!pay} onOpenChange={o => !o && setPay(null)}><DialogContent><DialogHeader><DialogTitle>Registrar recebimento</DialogTitle></DialogHeader>{pay && <form className="grid gap-4" onSubmit={e => { e.preventDefault(); receive.mutate(); }}>
      <p className="text-sm text-muted-foreground">{pay.rec.description}</p>
      <div className="grid gap-2"><Label htmlFor="v">Valor recebido</Label><Input id="v" inputMode="decimal" value={pay.amount} onChange={e => setPay({ ...pay, amount: e.target.value })} required/></div>
      <div className="grid gap-2"><Label htmlFor="d">Data</Label><Input id="d" type="date" value={pay.paid_at} onChange={e => setPay({ ...pay, paid_at: e.target.value })} required/></div>
      <Button type="submit" disabled={receive.isPending}>Confirmar</Button></form>}</DialogContent></Dialog>
  </div>;
}
