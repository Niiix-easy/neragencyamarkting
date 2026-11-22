import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useOrg } from "@/lib/org";
import { useOrgTable } from "@/lib/db";
import { useLiveTables } from "@/lib/live";
import { entryAmount } from "@/lib/entry";
import { brl, dateBR } from "@/lib/format";
import { displayChargeStatus } from "@/lib/ops";
import { PageHeader, StatCard, StatusBadge } from "@/components/ner/PageHeader";
import { FinanceExport } from "@/components/ner/FinanceExport";
import { EntryImport } from "@/components/ner/EntryImport";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/lancamentos")({
  head: () => ({ meta: [{ title: "Lançamentos — NER AGENCY OS" }, { name: "description", content: "Cadastro de receitas e custos por unidade, com vencimento e pagamentos ligados ao P&L." }, { property: "og:title", content: "Lançamentos — NER AGENCY OS" }, { property: "og:description", content: "Receitas, custos e pagamentos da unidade." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});
const today = () => new Date().toISOString().slice(0,10);
const blank = () => ({ id: crypto.randomUUID(), kind: "receita", description: "", party: "", client: "none", category: "Outros", amount: "", due: today(), settled: true, paid: today(), method: "PIX / Transferência" });
function Page() {
  const o = useOrg();
  const qc = useQueryClient();
  const recs = useOrgTable("receivables", o.org?.id);
  const costs = useOrgTable("payables", o.org?.id);
  const clients = useOrgTable("clients", o.org?.id);
  useLiveTables(["receivables", "payables", "payments", "payable_payments"], o.org?.id);
  const [form, setForm] = useState<ReturnType<typeof blank> | null>(null);
  const [kind, setKind] = useState("all");
  const [search, setSearch] = useState("");
  const [month, setMonth] = useState("");
  const save = useMutation({
    mutationFn: async () => {
      if (!form || !o.org || !o.can("finance.write")) throw new Error("Sem permissão para cadastrar.");
      const { error } = await supabase.rpc("register_financial_entry", { _id: form.id, _org: o.org.id, _kind: form.kind, _description: form.description, _amount: entryAmount(form.amount), _due: form.due, ...(form.settled ? { _paid: form.paid } : {}), ...(form.party ? { _party: form.party } : {}), ...(form.client !== "none" ? { _client: form.client } : {}), _category: form.category, _method: form.method });
      if (error) throw error;
    },
    onSuccess: () => { setForm(null); void qc.invalidateQueries(); toast.success("Lançamento cadastrado"); },
    onError: (e: Error) => toast.error(e.message),
  });
  if (!o.can("finance")) return <p>Seu perfil não tem acesso aos lançamentos.</p>;
  const rows = [
    ...(recs.data ?? []).map(r => ({ ...r, kind: "receita", party: clients.data?.find(c => c.id === r.client_id)?.name ?? "—" })),
    ...(costs.data ?? []).map(r => ({ ...r, kind: "custo", party: r.supplier })),
  ].filter(r => (kind === "all" || kind === r.kind) && (!month || r.due_date?.slice(0,7) === month) && `${r.description} ${r.party}`.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR"))).sort((a,b) => b.created_at.localeCompare(a.created_at));
  const received = rows.filter(r => r.kind === "receita").reduce((s,r) => s + Number(r.paid_amount),0);
  const paid = rows.filter(r => r.kind === "custo").reduce((s,r) => s + Number(r.paid_amount),0);
  return <div>
    <PageHeader title="Lançamentos" subtitle={o.org?.name ?? ""} actions={<div className="flex flex-wrap gap-2"><FinanceExport/>{o.can("finance.write") && o.org && <EntryImport orgId={o.org.id} clients={clients.data ?? []}/>}{o.can("finance.write") && <Button variant="brand" onClick={() => setForm(blank())}><Plus/> Novo lançamento</Button>}</div>}/>
    <div className="mb-6 grid gap-4 sm:grid-cols-3"><StatCard label="Recebido" value={brl(received)} tone="success"/><StatCard label="Custo pago" value={brl(paid)} tone="warning"/><StatCard label="Resultado dos lançamentos" value={brl(received-paid)} tone={received>=paid ? "success" : "destructive"}/></div>
    <div className="mb-5 flex flex-wrap items-end gap-3"><div className="w-48"><Label>Tipo</Label><Select value={kind} onValueChange={setKind}><SelectTrigger aria-label="Tipo de lançamento"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">Todos</SelectItem><SelectItem value="receita">Receitas</SelectItem><SelectItem value="custo">Custos</SelectItem></SelectContent></Select></div><div><Label htmlFor="month">Mês do vencimento</Label><Input id="month" type="month" value={month} onChange={e => setMonth(e.target.value)}/></div><Input aria-label="Buscar lançamento" placeholder="Buscar descrição ou contato" className="w-64 max-w-full" value={search} onChange={e => setSearch(e.target.value)}/><Button variant="ghost" asChild><Link to="/receita">Receita & P&L mensal <ArrowUpRight/></Link></Button></div>
    {recs.isError || costs.isError ? <p role="alert">Não foi possível carregar os lançamentos.</p> : recs.isLoading || costs.isLoading ? <p role="status">Carregando lançamentos…</p> : <Table><TableHeader><TableRow>{["Tipo", "Descrição", "Cliente / fornecedor", "Vencimento", "Valor", "Recebido / pago", "Status", ""].map((h,i) => <TableHead key={i}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>{!rows.length && <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">Nenhum lançamento neste filtro.</TableCell></TableRow>}{rows.map(r => <TableRow key={`${r.kind}-${r.id}`}><TableCell><span className={`flex items-center gap-2 ${r.kind === "receita" ? "text-success" : "text-warning"}`}>{r.kind === "receita" ? <ArrowUpRight className="size-4"/> : <ArrowDownRight className="size-4"/>}{r.kind === "receita" ? "Receita" : "Custo"}</span></TableCell><TableCell className="min-w-48">{r.description}</TableCell><TableCell>{r.party}</TableCell><TableCell className="whitespace-nowrap">{dateBR(r.due_date)}</TableCell><TableCell className="whitespace-nowrap font-mono">{brl(r.amount)}</TableCell><TableCell className="whitespace-nowrap font-mono">{brl(r.paid_amount)}</TableCell><TableCell><StatusBadge value={displayChargeStatus(r.status,r.due_date)}/></TableCell><TableCell>{r.status !== "Pago" && r.status !== "Cancelado" && <Button asChild variant="outline" size="sm"><Link to={r.kind === "receita" ? "/pagamentos" : "/contas-a-pagar"}>Pagamentos</Link></Button>}</TableCell></TableRow>)}</TableBody></Table>}
    <Dialog open={form !== null} onOpenChange={v => { if (!v && !save.isPending) setForm(null); }}><DialogContent><DialogHeader><DialogTitle>Novo lançamento</DialogTitle></DialogHeader>{form && <form id="entry" className="space-y-4" onSubmit={e => { e.preventDefault(); save.mutate(); }}>
      <div><Label>Tipo</Label><Select value={form.kind} onValueChange={v => setForm({...form,kind:v})}><SelectTrigger aria-label="Tipo do novo lançamento"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="receita">Receita</SelectItem><SelectItem value="custo">Custo</SelectItem></SelectContent></Select></div>
      <div><Label htmlFor="description">Descrição</Label><Input id="description" required value={form.description} onChange={e => setForm({...form,description:e.target.value})}/></div>
      {form.kind === "custo" ? <div><Label htmlFor="supplier">Fornecedor</Label><Input id="supplier" required value={form.party} onChange={e => setForm({...form,party:e.target.value})}/></div> : <div><Label>Cliente</Label><Select value={form.client} onValueChange={v => setForm({...form,client:v})}><SelectTrigger aria-label="Cliente"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="none">Sem vínculo</SelectItem>{(clients.data ?? []).map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></div>}
      {form.kind === "custo" && <div><Label>Categoria</Label><Select value={form.category} onValueChange={v => setForm({...form,category:v})}><SelectTrigger aria-label="Categoria"><SelectValue/></SelectTrigger><SelectContent>{["Infraestrutura","Produção","Mídia","Pessoal","Software","Impostos","Outros"].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>}
      <div className="grid grid-cols-2 gap-3"><div><Label htmlFor="amount">Valor (R$)</Label><Input id="amount" type="number" min="0.01" step="0.01" required value={form.amount} onChange={e => setForm({...form,amount:e.target.value})}/></div><div><Label htmlFor="due">Vencimento</Label><Input id="due" type="date" required value={form.due} onChange={e => setForm({...form,due:e.target.value})}/></div></div>
      <div className="flex items-center gap-2"><Checkbox id="settled" checked={form.settled} onCheckedChange={v => setForm({...form,settled:v === true})}/><Label htmlFor="settled">{form.kind === "receita" ? "Já recebido integralmente" : "Já pago integralmente"}</Label></div>
      {form.settled && <div className="grid grid-cols-2 gap-3"><div><Label htmlFor="paid">Data do pagamento</Label><Input id="paid" type="date" required value={form.paid} onChange={e => setForm({...form,paid:e.target.value})}/></div><div><Label>Forma</Label><Select value={form.method} onValueChange={v => setForm({...form,method:v})}><SelectTrigger aria-label="Forma de pagamento"><SelectValue/></SelectTrigger><SelectContent>{["PIX / Transferência","Boleto","Cartão","Dinheiro"].map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent></Select></div></div>}
    </form>}<DialogFooter><Button variant="outline" disabled={save.isPending} onClick={() => setForm(null)}>Cancelar</Button><Button form="entry" type="submit" variant="brand" disabled={save.isPending}>{save.isPending ? "Salvando…" : "Salvar lançamento"}</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}