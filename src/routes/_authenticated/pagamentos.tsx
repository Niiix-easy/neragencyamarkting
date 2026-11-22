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
import { useClientOptions } from "@/lib/options";
import { brl, dateBR } from "@/lib/format";
import { displayChargeStatus } from "@/lib/ops";

export const Route = createFileRoute("/_authenticated/pagamentos")({
  head: () => ({ meta: [{ title: "Cobranças & Pagamentos — NER AGENCY OS" }, { name: "description", content: "Cobranças com vencimento e status, e registro de pagamentos recebidos." }, { property: "og:title", content: "Cobranças & Pagamentos — NER AGENCY OS" }, { property: "og:description", content: "Cobranças com vencimento e status, e registro de pagamentos recebidos." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

const today = () => new Date().toISOString().slice(0, 10);
const sel = "flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm";

function Page() {
  const { org, can } = useOrg();
  const w = can("finance.write");
  const recs = useOrgTable("receivables", org?.id);
  const pays = useOrgTable("payments", org?.id);
  const clients = useClientOptions();
  const qc = useQueryClient();
  const [filter, setFilter] = useState("Todas");
  const [charge, setCharge] = useState<{ description: string; client_id: string; amount: string; due_date: string } | null>(null);
  const [pay, setPay] = useState<{ rec: Row<"receivables">; amount: string; paid_at: string; method: string; reference: string } | null>(null);

  const refresh = () => { qc.invalidateQueries({ queryKey: ["receivables"] }); qc.invalidateQueries({ queryKey: ["payments"] }); };
  const err = (e: Error) => toast.error(e.message.includes("row-level") ? "Seu perfil não tem permissão para isso." : e.message);

  const createCharge = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("receivables").insert({ organization_id: org!.id, description: charge!.description, client_id: charge!.client_id || null, amount: Number(charge!.amount), due_date: charge!.due_date || null, status: "Pendente" });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Cobrança criada"); setCharge(null); refresh(); }, onError: err,
  });
  const registerPay = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("payments").insert({ organization_id: org!.id, receivable_id: pay!.rec.id, amount: Number(pay!.amount), paid_at: pay!.paid_at, method: pay!.method || null, reference: pay!.reference || null });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Pagamento registrado"); setPay(null); refresh(); }, onError: err,
  });
  const removePay = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("payments").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { toast.success("Pagamento removido"); refresh(); }, onError: err,
  });

  const list = useMemo(() => (recs.data ?? []).map((r) => ({ ...r, view: displayChargeStatus(r.status, r.due_date) })).filter((r) => filter === "Todas" || r.view === filter)
    .sort((a, b) => (a.due_date ?? "9").localeCompare(b.due_date ?? "9")), [recs.data, filter]);
  const all = (recs.data ?? []).map((r) => ({ ...r, view: displayChargeStatus(r.status, r.due_date) }));
  const open = (r: { amount: number; paid_amount: number }) => Number(r.amount) - Number(r.paid_amount);
  const sum = (xs: typeof all) => xs.reduce((s, r) => s + open(r), 0);
  const recName = (id: string) => recs.data?.find((r) => r.id === id)?.description ?? "—";

  return (
    <div>
      <PageHeader title="Cobranças & Pagamentos" subtitle="Cada cobrança tem vencimento e status; os pagamentos registrados atualizam o financeiro."
        actions={w && <Button variant="brand" onClick={() => setCharge({ description: "", client_id: "", amount: "", due_date: today() })}><Plus /> Nova cobrança</Button>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Recebido (pagamentos)" value={brl((pays.data ?? []).reduce((s, p) => s + Number(p.amount), 0))} tone="success" />
        <StatCard label="Em aberto" value={brl(sum(all.filter((r) => r.view === "Pendente" || r.view === "Parcial")))} tone="primary" />
        <StatCard label="Vencido" value={brl(sum(all.filter((r) => r.view === "Vencido")))} tone="destructive" />
        <StatCard label="Cobranças" value={String(all.length)} hint={`${all.filter((r) => r.view === "Pago").length} pagas`} />
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {["Todas", "Pendente", "Parcial", "Vencido", "Pago", "Cancelado"].map((x) => (
          <button key={x} type="button" onClick={() => setFilter(x)} className={`rounded-full border px-3 py-1 text-xs ${filter === x ? "border-primary bg-primary/15 text-primary" : "text-muted-foreground"}`}>{x}</button>
        ))}
      </div>
      <div className="mb-10 overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Cobrança</TableHead><TableHead>Vencimento</TableHead><TableHead className="text-right">Valor</TableHead><TableHead className="text-right">Pago</TableHead><TableHead className="text-right">Saldo</TableHead><TableHead>Status</TableHead>{w && <TableHead />}</TableRow></TableHeader>
          <TableBody>
            {recs.error && <TableRow><TableCell colSpan={7} className="py-10 text-center text-destructive">Sem permissão para ver estes dados.</TableCell></TableRow>}
            {!recs.isLoading && list.length === 0 && <TableRow><TableCell colSpan={7} className="py-10 text-center text-muted-foreground">Nenhuma cobrança neste filtro.</TableCell></TableRow>}
            {list.map((r) => (
              <TableRow key={r.id}>
                <TableCell><p className="font-medium">{r.description}</p><p className="text-xs text-muted-foreground">{clients.label(r.client_id)}</p></TableCell>
                <TableCell>{dateBR(r.due_date)}</TableCell>
                <TableCell className="text-right font-mono">{brl(r.amount)}</TableCell>
                <TableCell className="text-right font-mono">{brl(r.paid_amount)}</TableCell>
                <TableCell className="text-right font-mono">{brl(Math.max(0, open(r)))}</TableCell>
                <TableCell><StatusBadge value={r.view} /></TableCell>
                {w && <TableCell className="text-right">{r.status !== "Pago" && r.status !== "Cancelado" && (
                  <Button size="sm" variant="outline" onClick={() => setPay({ rec: r, amount: String(Math.max(0, open(r))), paid_at: today(), method: "PIX / Transferência", reference: "" })}><HandCoins /> Registrar pagamento</Button>
                )}</TableCell>}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <h2 className="mb-3 font-display text-lg font-semibold">Pagamentos recebidos</h2>
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Data</TableHead><TableHead>Cobrança</TableHead><TableHead>Forma</TableHead><TableHead>Referência</TableHead><TableHead className="text-right">Valor</TableHead>{w && <TableHead />}</TableRow></TableHeader>
          <TableBody>
            {(pays.data ?? []).length === 0 && <TableRow><TableCell colSpan={6} className="py-10 text-center text-muted-foreground">Nenhum pagamento registrado.</TableCell></TableRow>}
            {[...(pays.data ?? [])].sort((a, b) => b.paid_at.localeCompare(a.paid_at)).map((p) => (
              <TableRow key={p.id}>
                <TableCell>{dateBR(p.paid_at)}</TableCell>
                <TableCell>{recName(p.receivable_id)}</TableCell>
                <TableCell>{p.method ?? "—"}</TableCell>
                <TableCell className="font-mono text-xs">{p.reference ?? "—"}</TableCell>
                <TableCell className="text-right font-mono">{brl(p.amount)}</TableCell>
                {w && <TableCell className="text-right"><Button size="icon" variant="ghost" aria-label="Remover pagamento" onClick={() => confirm("Remover este pagamento? A cobrança volta a ficar em aberto.") && removePay.mutate(p.id)}><Trash2 className="text-destructive" /></Button></TableCell>}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!charge} onOpenChange={(v) => !v && setCharge(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Nova cobrança</DialogTitle></DialogHeader>
          {charge && <form id="charge" onSubmit={(e) => { e.preventDefault(); createCharge.mutate(); }} className="space-y-3">
            <div className="space-y-1"><Label htmlFor="c-desc">Descrição</Label><Input id="c-desc" required value={charge.description} onChange={(e) => setCharge({ ...charge, description: e.target.value })} /></div>
            <div className="space-y-1"><Label htmlFor="c-cli">Cliente</Label><select id="c-cli" className={sel} value={charge.client_id} onChange={(e) => setCharge({ ...charge, client_id: e.target.value })}><option value="">—</option>{clients.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label htmlFor="c-amt">Valor (R$)</Label><Input id="c-amt" type="number" step="0.01" min="0.01" required value={charge.amount} onChange={(e) => setCharge({ ...charge, amount: e.target.value })} /></div>
              <div className="space-y-1"><Label htmlFor="c-due">Vencimento</Label><Input id="c-due" type="date" required value={charge.due_date} onChange={(e) => setCharge({ ...charge, due_date: e.target.value })} /></div>
            </div>
          </form>}
          <DialogFooter><Button form="charge" type="submit" variant="brand" disabled={createCharge.isPending}>Criar cobrança</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!pay} onOpenChange={(v) => !v && setPay(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Registrar pagamento</DialogTitle></DialogHeader>
          {pay && <form id="pay" onSubmit={(e) => { e.preventDefault(); registerPay.mutate(); }} className="space-y-3">
            <p className="text-sm text-muted-foreground">{pay.rec.description} · saldo {brl(open(pay.rec))}</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label htmlFor="p-amt">Valor (R$)</Label><Input id="p-amt" type="number" step="0.01" min="0.01" required value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} /></div>
              <div className="space-y-1"><Label htmlFor="p-date">Data</Label><Input id="p-date" type="date" required value={pay.paid_at} onChange={(e) => setPay({ ...pay, paid_at: e.target.value })} /></div>
            </div>
            <div className="space-y-1"><Label htmlFor="p-met">Forma</Label><select id="p-met" className={sel} value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>{["PIX / Transferência", "Boleto", "Cartão", "Dinheiro"].map((m) => <option key={m}>{m}</option>)}</select></div>
            <div className="space-y-1"><Label htmlFor="p-ref">Referência</Label><Input id="p-ref" value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} /></div>
          </form>}
          <DialogFooter><Button form="pay" type="submit" variant="brand" disabled={registerPay.isPending}>Confirmar pagamento</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
