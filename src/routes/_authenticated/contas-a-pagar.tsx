import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { HandCoins, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, StatCard, StatusBadge } from "@/components/ner/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useOrgTable, type Row } from "@/lib/db";
import { useOrg } from "@/lib/org";
import { useLiveTables } from "@/lib/live";
import { brl, dateBR } from "@/lib/format";
import { displayChargeStatus } from "@/lib/ops";

export const Route = createFileRoute("/_authenticated/contas-a-pagar")({
  head: () => ({ meta: [{ title: "Contas a pagar — NER AGENCY OS" }, { name: "description", content: "Contas a pagar com vencimento, status e pagamentos, ligadas ao P&L." }, { property: "og:title", content: "Contas a pagar — NER AGENCY OS" }, { property: "og:description", content: "Contas a pagar com vencimento, status e pagamentos, ligadas ao P&L." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

const today = () => new Date().toISOString().slice(0, 10);
const sel = "flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm";
const CATS = ["Infraestrutura", "Produção", "Mídia", "Pessoal", "Software", "Impostos", "Outros"];

function Page() {
  const { org, can } = useOrg();
  const w = can("finance.write");
  useLiveTables(["payables", "payable_payments"], org?.id);
  const bills = useOrgTable("payables", org?.id);
  const pays = useOrgTable("payable_payments", org?.id);
  const qc = useQueryClient();
  const [filter, setFilter] = useState("Todas");
  const [bill, setBill] = useState<{ supplier: string; description: string; category: string; amount: string; due_date: string } | null>(null);
  const [pay, setPay] = useState<{ row: Row<"payables">; amount: string; paid_at: string; method: string; reference: string } | null>(null);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["payables"] }); qc.invalidateQueries({ queryKey: ["payable_payments"] }); };
  const err = (e: Error) => toast.error(e.message.includes("row-level") ? "Seu perfil não tem permissão para isso." : e.message);

  const create = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("payables").insert({ organization_id: org!.id, supplier: bill!.supplier, description: bill!.description || null, category: bill!.category, amount: Number(bill!.amount), due_date: bill!.due_date, status: "Pendente" });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Conta criada"); setBill(null); refresh(); }, onError: err,
  });
  const register = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("payable_payments").insert({ organization_id: org!.id, payable_id: pay!.row.id, amount: Number(pay!.amount), paid_at: pay!.paid_at, method: pay!.method, reference: pay!.reference || null });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Pagamento registrado"); setPay(null); refresh(); }, onError: err,
  });
  const removePay = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("payable_payments").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { toast.success("Pagamento removido"); refresh(); }, onError: err,
  });

  const all = (bills.data ?? []).map((b) => ({ ...b, view: displayChargeStatus(b.status, b.due_date) }));
  const list = useMemo(() => all.filter((b) => filter === "Todas" || b.view === filter).sort((a, b) => (a.due_date ?? "9").localeCompare(b.due_date ?? "9")), [all, filter]);
  const open = (b: { amount: number; paid_amount: number }) => Number(b.amount) - Number(b.paid_amount);
  const sum = (xs: typeof all) => xs.reduce((s, b) => s + open(b), 0);

  return (
    <div>
      <PageHeader title="Contas a pagar" subtitle="Vencimentos, status e pagamentos; o P&L e o relatório atualizam sozinhos."
        actions={w && <Button variant="brand" onClick={() => setBill({ supplier: "", description: "", category: "Outros", amount: "", due_date: today() })}><Plus /> Nova conta</Button>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pago" value={brl((pays.data ?? []).reduce((s, p) => s + Number(p.amount), 0))} tone="success" />
        <StatCard label="A pagar" value={brl(sum(all.filter((b) => b.view === "Pendente" || b.view === "Parcial")))} tone="primary" />
        <StatCard label="Vencido" value={brl(sum(all.filter((b) => b.view === "Vencido")))} tone="destructive" />
        <StatCard label="Contas" value={String(all.length)} hint={`${all.filter((b) => b.view === "Pago").length} pagas`} />
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {["Todas", "Pendente", "Parcial", "Vencido", "Pago", "Cancelado"].map((x) => (
          <button key={x} type="button" onClick={() => setFilter(x)} className={`rounded-full border px-3 py-1 text-xs ${filter === x ? "border-primary bg-primary/15 text-primary" : "text-muted-foreground"}`}>{x}</button>
        ))}
      </div>
      <div className="mb-10 overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Fornecedor</TableHead><TableHead>Categoria</TableHead><TableHead>Vencimento</TableHead><TableHead className="text-right">Valor</TableHead><TableHead className="text-right">Pago</TableHead><TableHead className="text-right">Saldo</TableHead><TableHead>Status</TableHead>{w && <TableHead />}</TableRow></TableHeader>
          <TableBody>
            {bills.error && <TableRow><TableCell colSpan={8} className="py-10 text-center text-destructive">Sem permissão para ver estes dados.</TableCell></TableRow>}
            {!bills.isLoading && list.length === 0 && <TableRow><TableCell colSpan={8} className="py-10 text-center text-muted-foreground">Nenhuma conta neste filtro.</TableCell></TableRow>}
            {list.map((b) => (
              <TableRow key={b.id}>
                <TableCell><p className="font-medium">{b.supplier}</p><p className="text-xs text-muted-foreground">{b.description}</p></TableCell>
                <TableCell>{b.category ?? "—"}</TableCell>
                <TableCell>{dateBR(b.due_date)}</TableCell>
                <TableCell className="text-right font-mono">{brl(b.amount)}</TableCell>
                <TableCell className="text-right font-mono">{brl(b.paid_amount)}</TableCell>
                <TableCell className="text-right font-mono">{brl(Math.max(0, open(b)))}</TableCell>
                <TableCell><StatusBadge value={b.view} /></TableCell>
                {w && <TableCell className="text-right">{b.status !== "Pago" && b.status !== "Cancelado" && (
                  <Button size="sm" variant="outline" onClick={() => setPay({ row: b, amount: String(Math.max(0, open(b))), paid_at: today(), method: "PIX / Transferência", reference: "" })}><HandCoins /> Pagar</Button>
                )}</TableCell>}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <h2 className="mb-3 text-lg font-semibold">Pagamentos realizados</h2>
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Data</TableHead><TableHead>Conta</TableHead><TableHead>Forma</TableHead><TableHead>Referência</TableHead><TableHead className="text-right">Valor</TableHead>{w && <TableHead />}</TableRow></TableHeader>
          <TableBody>
            {(pays.data ?? []).length === 0 && <TableRow><TableCell colSpan={6} className="py-10 text-center text-muted-foreground">Nenhum pagamento registrado.</TableCell></TableRow>}
            {[...(pays.data ?? [])].sort((a, b) => b.paid_at.localeCompare(a.paid_at)).map((p) => (
              <TableRow key={p.id}>
                <TableCell>{dateBR(p.paid_at)}</TableCell>
                <TableCell>{bills.data?.find((b) => b.id === p.payable_id)?.supplier ?? "—"}</TableCell>
                <TableCell>{p.method ?? "—"}</TableCell>
                <TableCell className="font-mono text-xs">{p.reference ?? "—"}</TableCell>
                <TableCell className="text-right font-mono">{brl(p.amount)}</TableCell>
                {w && <TableCell className="text-right"><Button size="icon" variant="ghost" aria-label="Remover pagamento" onClick={() => confirm("Remover este pagamento? A conta volta a ficar em aberto.") && removePay.mutate(p.id)}><Trash2 className="text-destructive" /></Button></TableCell>}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!bill} onOpenChange={(v) => !v && setBill(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Nova conta a pagar</DialogTitle></DialogHeader>
          {bill && <form id="bill" onSubmit={(e) => { e.preventDefault(); create.mutate(); }} className="space-y-3">
            <div className="space-y-1"><Label htmlFor="b-sup">Fornecedor</Label><Input id="b-sup" required value={bill.supplier} onChange={(e) => setBill({ ...bill, supplier: e.target.value })} /></div>
            <div className="space-y-1"><Label htmlFor="b-desc">Descrição</Label><Input id="b-desc" value={bill.description} onChange={(e) => setBill({ ...bill, description: e.target.value })} /></div>
            <div className="space-y-1"><Label htmlFor="b-cat">Categoria</Label><select id="b-cat" className={sel} value={bill.category} onChange={(e) => setBill({ ...bill, category: e.target.value })}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label htmlFor="b-amt">Valor (R$)</Label><Input id="b-amt" type="number" step="0.01" min="0.01" required value={bill.amount} onChange={(e) => setBill({ ...bill, amount: e.target.value })} /></div>
              <div className="space-y-1"><Label htmlFor="b-due">Vencimento</Label><Input id="b-due" type="date" required value={bill.due_date} onChange={(e) => setBill({ ...bill, due_date: e.target.value })} /></div>
            </div>
          </form>}
          <DialogFooter><Button form="bill" type="submit" variant="brand" disabled={create.isPending}>Criar conta</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={!!pay} onOpenChange={(v) => !v && setPay(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Registrar pagamento</DialogTitle></DialogHeader>
          {pay && <form id="bpay" onSubmit={(e) => { e.preventDefault(); register.mutate(); }} className="space-y-3">
            <p className="text-sm text-muted-foreground">{pay.row.supplier} · saldo {brl(open(pay.row))}</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label htmlFor="bp-amt">Valor (R$)</Label><Input id="bp-amt" type="number" step="0.01" min="0.01" required value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} /></div>
              <div className="space-y-1"><Label htmlFor="bp-date">Data</Label><Input id="bp-date" type="date" required value={pay.paid_at} onChange={(e) => setPay({ ...pay, paid_at: e.target.value })} /></div>
            </div>
            <div className="space-y-1"><Label htmlFor="bp-met">Forma</Label><select id="bp-met" className={sel} value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>{["PIX / Transferência", "Boleto", "Cartão", "Débito automático"].map((m) => <option key={m}>{m}</option>)}</select></div>
            <div className="space-y-1"><Label htmlFor="bp-ref">Referência</Label><Input id="bp-ref" value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} /></div>
          </form>}
          <DialogFooter><Button form="bpay" type="submit" variant="brand" disabled={register.isPending}>Confirmar pagamento</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
