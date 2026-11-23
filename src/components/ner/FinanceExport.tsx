import { useState } from "react";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useOrg } from "@/lib/org";
import { brl } from "@/lib/format";
import { buildCsv, buildSummary, inPeriod, type ExportData } from "@/lib/finance-export";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function FinanceExport() {
  const o = useOrg();
  const orgs = o.orgs.filter((x) => o.canInOrg(x.id, "finance"));
  const [open, setOpen] = useState(false);
  const [orgId, setOrgId] = useState<string>(o.org?.id ?? "all");
  const [from, setFrom] = useState(() => new Date(new Date().getFullYear(), 0, 1).toISOString().slice(0, 10));
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [ready, setReady] = useState<{ data: ExportData; csv: Blob; pdf: Blob; name: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const prepare = async () => {
    setBusy(true); setReady(null);
    try {
      const ids = orgs.filter(x => orgId === "all" || x.id === orgId).map(x => x.id);
      if (!ids.length) throw new Error("Sem permissão para exportar esta unidade.");
      const [r, p, c, cl] = await Promise.all([
        supabase.from("receivables").select("*").in("organization_id", ids).order("due_date"),
        supabase.from("payables").select("*").in("organization_id", ids).order("due_date"),
        supabase.from("commissions").select("*").in("organization_id", ids).order("created_at"),
        supabase.from("clients").select("id, name").in("organization_id", ids),
      ]);
      const pm = await supabase.from("payments").select("*").in("organization_id", ids).order("paid_at");
      if (r.error) throw r.error;
      const cname = (id: string | null) => cl.data?.find((x) => x.id === id)?.name ?? "—";
      const data: ExportData = {
        orgNames: Object.fromEntries(orgs.map((x) => [x.id, x.name])),
        from, to,
        receivables: (r.data ?? []).filter((x) => inPeriod(x.due_date, from, to)).map((x) => ({ ...x, client_name: cname(x.client_id) })),
        payables: (p.data ?? []).filter((x) => inPeriod(x.due_date, from, to)),
        commissions: (c.data ?? []).filter((x) => inPeriod(x.created_at, from, to)),
        payments: (pm.data ?? []).filter((x) => inPeriod(x.paid_at, from, to)).map((x) => ({ ...x, charge: r.data?.find((y) => y.id === x.receivable_id)?.description ?? "—" })),
      };
      const name = `financeiro-${orgId === "all" ? "todas" : orgId}-${from || "inicio"}_${to || "hoje"}`;
      const pdf = await buildPdf(data);
      setReady({ data, csv: new Blob([buildCsv(data)], { type: "text/csv;charset=utf-8" }), pdf, name });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}><Download /> Exportar relatório</Button>
      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setReady(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Exportar relatório financeiro</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="exp-org">Organização</Label>
              <select id="exp-org" value={orgId} onChange={(e) => { setOrgId(e.target.value); setReady(null); }} className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                {orgs.length > 1 && <option value="all">Todas as organizações</option>}
                {orgs.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label htmlFor="exp-from">De</Label><Input id="exp-from" type="date" value={from} onChange={(e) => { setFrom(e.target.value); setReady(null); }} /></div>
              <div className="space-y-1.5"><Label htmlFor="exp-to">Até</Label><Input id="exp-to" type="date" value={to} onChange={(e) => { setTo(e.target.value); setReady(null); }} /></div>
            </div>
            {ready && (
              <p className="rounded-lg border bg-card p-3 text-sm">
                {ready.data.receivables.length} recebíveis · {ready.data.payables.length} pagáveis · {ready.data.commissions.length} comissões · resultado {brl(buildSummary(ready.data).result)}
              </p>
            )}
          </div>
          <DialogFooter className="gap-2">
            {!ready ? (
              <Button variant="brand" onClick={prepare} disabled={busy}>{busy ? "Preparando…" : "Gerar relatório"}</Button>
            ) : (
              <>
                <Button variant="outline" onClick={() => downloadBlob(ready.csv, `${ready.name}.csv`)}><FileSpreadsheet /> Baixar CSV</Button>
                <Button variant="brand" onClick={() => downloadBlob(ready.pdf, `${ready.name}.pdf`)}><FileText /> Baixar PDF</Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

async function buildPdf(d: ExportData): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const s = buildSummary(d);
  const org = (id: string) => d.orgNames[id] ?? id;
  const dt = (v: string | null) => (v ? new Date(`${v.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR") : "—");
  const head = { fillColor: [14, 116, 144] as [number, number, number] };
  doc.setFontSize(16); doc.text("NER AGENCY OS — Relatório financeiro", 40, 50);
  doc.setFontSize(10); doc.setTextColor(100);
  const orgsIn = [...new Set([...d.receivables, ...d.payables, ...d.commissions].map((x) => org(x.organization_id)))];
  doc.text(`Período: ${dt(d.from)} a ${dt(d.to)}   ·   Organizações: ${orgsIn.join(", ") || "—"}`, 40, 68);
  doc.text(`Gerado em ${new Date().toLocaleString("pt-BR")}`, 40, 82);
  doc.setTextColor(0);
  autoTable(doc, { startY: 100, head: [["Resumo", "Valor"]], headStyles: head, body: [
    ["Recebido", brl(s.received)], ["A receber", brl(s.toReceive)], ["Em atraso", brl(s.overdue)], ["Pago", brl(s.paid)],
    ["A pagar", brl(s.toPay)], ["Comissões", brl(s.commissions)], ["Resultado realizado", brl(s.result)],
  ] });
  const next = () => ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 24);
  autoTable(doc, { startY: next(), head: [["Recebíveis", "Cliente", "Org.", "Venc.", "Valor", "Pago", "Status"]], headStyles: head, styles: { fontSize: 8 },
    body: d.receivables.map((r) => [r.description, r.client_name, org(r.organization_id), dt(r.due_date), brl(r.amount), brl(r.paid_amount), r.status]) });
  autoTable(doc, { startY: next(), head: [["Pagáveis", "Categoria", "Org.", "Venc.", "Valor", "Pago", "Status"]], headStyles: head, styles: { fontSize: 8 },
    body: d.payables.map((p) => [p.supplier, p.category ?? "—", org(p.organization_id), dt(p.due_date), brl(p.amount), brl(p.paid_amount ?? 0), p.status]) });
  autoTable(doc, { startY: next(), head: [["Comissões", "Cliente", "Org.", "Data", "Valor", "Status"]], headStyles: head, styles: { fontSize: 8 },
    body: d.commissions.map((c) => [c.responsible, c.client_name ?? "—", org(c.organization_id), dt(c.created_at), brl(c.commission_value), c.status]) });
  const pays = d.payments ?? [];
  autoTable(doc, { startY: next(), head: [["Pagamentos recebidos", "Org.", "Data", "Forma", "Valor"]], headStyles: head, styles: { fontSize: 8 },
    body: [...pays.map((p) => [p.charge, org(p.organization_id), dt(p.paid_at), p.method ?? "—", brl(p.amount)]), ["Total", "", "", "", brl(pays.reduce((t, p) => t + Number(p.amount || 0), 0))]] });
  return doc.output("blob");
}
