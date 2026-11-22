import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { parseCsv, parseEntryRows, type ImportResult } from "@/lib/entry-import";
import { brl, dateBR } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function EntryImport({ orgId, clients }: { orgId: string; clients: { id: string; name: string }[] }) {
  const input = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();
  const [result, setResult] = useState<ImportResult | null>(null);
  const [busy, setBusy] = useState(false);
  async function read(file: File) {
    try {
      let rows: unknown[][];
      if (/\.xlsx$/i.test(file.name)) { const { readSheet } = await import("read-excel-file/browser"); rows = (await readSheet(file)) as unknown[][]; }
      else rows = parseCsv(await file.text());
      setResult(parseEntryRows(rows));
    } catch { toast.error("Não foi possível ler a planilha. Use .xlsx ou .csv."); }
  }
  async function confirm() {
    if (!result) return;
    setBusy(true);
    let ok = 0; const failed: string[] = [];
    for (const e of result.entries) {
      const client = e.kind === "receita" ? clients.find(c => c.name.toLocaleLowerCase("pt-BR") === e.party.toLocaleLowerCase("pt-BR"))?.id : undefined;
      const { error } = await supabase.rpc("register_financial_entry", { _id: crypto.randomUUID(), _org: orgId, _kind: e.kind, _description: e.description, _amount: e.amount, _due: e.due, ...(e.paid ? { _paid: e.paid } : {}), ...(e.party ? { _party: e.party } : {}), ...(client ? { _client: client } : {}), _category: e.category, _method: e.method });
      if (error) failed.push(`${e.description}: ${error.message}`); else ok++;
    }
    setBusy(false); void qc.invalidateQueries();
    if (failed.length) toast.error(`${ok} importados, ${failed.length} com erro: ${failed[0]}`); else { toast.success(`${ok} lançamentos importados`); setResult(null); }
  }
  return <>
    <input ref={input} type="file" accept=".xlsx,.csv" className="hidden" aria-label="Arquivo da planilha" onChange={e => { const f = e.target.files?.[0]; if (f) void read(f); e.target.value = ""; }}/>
    <Button variant="outline" onClick={() => input.current?.click()}><Upload/> Importar planilha</Button>
    <Dialog open={result !== null} onOpenChange={v => { if (!v && !busy) setResult(null); }}><DialogContent className="max-w-3xl"><DialogHeader><DialogTitle>Importar lançamentos</DialogTitle><DialogDescription>Colunas: Tipo (Receita/Custo), Descrição, Cliente/Fornecedor, Valor, Vencimento, Pagamento (opcional = já pago), Categoria, Forma.</DialogDescription></DialogHeader>
      {result && <div className="max-h-[50vh] space-y-3 overflow-auto">
        {result.errors.length > 0 && <ul role="alert" className="text-sm text-destructive">{result.errors.map(e => <li key={e}>{e}</li>)}</ul>}
        <p className="text-sm">{result.entries.length} lançamentos prontos para importar.</p>
        {result.entries.length > 0 && <Table><TableHeader><TableRow>{["Tipo","Descrição","Contato","Valor","Vencimento","Pago em"].map(h => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>{result.entries.map((e,i) => <TableRow key={i}><TableCell>{e.kind === "receita" ? "Receita" : "Custo"}</TableCell><TableCell>{e.description}</TableCell><TableCell>{e.party || "—"}</TableCell><TableCell className="font-mono">{brl(e.amount)}</TableCell><TableCell>{dateBR(e.due)}</TableCell><TableCell>{e.paid ? dateBR(e.paid) : "—"}</TableCell></TableRow>)}</TableBody></Table>}
      </div>}
      <DialogFooter><Button variant="ghost" disabled={busy} onClick={() => setResult(null)}>Cancelar</Button><Button variant="brand" disabled={busy || !result?.entries.length} onClick={() => void confirm()}>{busy ? "Importando…" : `Importar ${result?.entries.length ?? 0}`}</Button></DialogFooter>
    </DialogContent></Dialog>
  </>;
}
