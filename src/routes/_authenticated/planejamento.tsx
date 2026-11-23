import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/ner/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useUnitReport } from "@/lib/unit-report-query";
import { useOrg } from "@/lib/org";
import { supabase } from "@/integrations/supabase/client";
import { PlannedPerformance } from "@/components/ner/PlannedPerformance";
import { UnitPlanningLines } from "@/components/ner/UnitPlanningLines";
import { planAmount, expensePlanTotal } from "@/lib/financial-planning";
import type { Row } from "@/lib/db";
import { brl } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/planejamento")({
  head: () => ({ meta: [{ title: "Planejamento financeiro mensal — NER AGENCY OS" }, { name: "description", content: "Defina receitas e custos previstos para os doze meses de cada unidade." }, { property: "og:title", content: "Planejamento financeiro mensal — NER AGENCY OS" }, { property: "og:description", content: "Orçamento mensal integrado ao P&L e ao desempenho financeiro." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});
function Page() {
  const q = useUnitReport();
  const o = useOrg();
  const [year, setYear] = useState(new Date().getUTCFullYear().toString());
  const [unit, setUnit] = useState("all");
  const units = q.units.filter(u => unit === "all" || unit === u.id);
  if (!q.units.length) return <p>Seu perfil não tem acesso ao planejamento financeiro.</p>;
  return <div><PageHeader title="Planejamento financeiro" subtitle="Receitas e custos previstos · por mês e unidade" actions={<div className="flex flex-wrap gap-2"><Input aria-label="Ano do planejamento" type="number" min="1900" max="9999" className="w-28" value={year} onChange={e => setYear(e.target.value)}/><Select value={unit} onValueChange={setUnit}><SelectTrigger className="w-56" aria-label="Unidade do planejamento"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">Todas as unidades</SelectItem>{q.units.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent></Select></div>}/>
    {/^[0-9]{4}$/.test(year) && !q.isLoading && !q.isError && <UnitPlanningLines year={year} units={units} data={q.data}/>}
    {q.isError ? <p role="alert">Não foi possível carregar o planejamento.</p> : q.isLoading ? <p role="status">Carregando planejamento…</p> : /^\d{4}$/.test(year) && units.map(u => <section key={u.id} className="mb-8"><h2 className="mb-4 text-lg font-semibold">{u.name}</h2><Table><TableHeader><TableRow>{["Mês", "Receita prevista (R$)", "Custos-base previstos (R$)", "Despesas detalhadas", "Lucro previsto", "Situação", ""].map((h, i) => <TableHead key={i}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>{Array.from({ length: 12 }, (_, i) => { const month = `${year}-${String(i + 1).padStart(2, "0")}`; const plan = q.data.financial_plans.find(p => p.organization_id === u.id && p.month === month); return <PlanRow key={`${month}-${plan?.revenue}-${plan?.costs}`} month={month} org={u.id} name={u.name} plan={plan} itemized={expensePlanTotal(u.id, month, q.data.expense_plans)} canWrite={o.canInOrg(u.id, "finance.write")}/>; })}</TableBody></Table></section>)}
    <div className="mb-6 flex flex-wrap gap-2"><Button asChild variant="outline"><Link to="/planejamento-despesas">Planejar despesas</Link></Button><Button asChild variant="outline"><Link to="/planejamento-metas">Planejar metas</Link></Button><Button asChild variant="outline"><Link to="/real-previsto">Comparar real × previsto</Link></Button></div>
    {/^[0-9]{4}$/.test(year) && !q.isLoading && !q.isError && <PlannedPerformance data={q.data} units={units} month={`${year}-${new Date().toISOString().slice(5, 7)}`} annual/>}
  </div>;
}
function PlanRow({ month, org, name, plan, itemized, canWrite }: { month: string; org: string; name: string; plan: Row<"financial_plans"> | undefined; itemized: number; canWrite: boolean }) {
  const [revenue, setRevenue] = useState(plan ? String(plan.revenue) : "");
  const [costs, setCosts] = useState(plan ? String(plan.costs) : "");
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const save = async () => {
    try {
      const values = { organization_id: org, month, revenue: planAmount(revenue), costs: planAmount(costs) };
      setBusy(true);
      const { error } = await supabase.from("financial_plans").upsert(values, { onConflict: "organization_id,month" });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["unit-report"] });
      toast.success(`Planejamento salvo · ${name} · ${month}`);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível salvar o planejamento."); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!plan || !window.confirm(`Remover o planejamento de ${name} em ${month}?`)) return;
    setBusy(true);
    const { error } = await supabase.from("financial_plans").delete().eq("id", plan.id).eq("organization_id", org);
    setBusy(false);
    if (error) { toast.error("Não foi possível remover o planejamento."); return; }
    await qc.invalidateQueries({ queryKey: ["unit-report"] });
    toast.success("Planejamento removido.");
  };
  return <TableRow><TableCell className="whitespace-nowrap font-medium">{month}</TableCell><TableCell><Input aria-label={`Receita prevista ${name} ${month}`} type="number" min="0" step="0.01" className="w-40" value={revenue} onChange={e => setRevenue(e.target.value)} disabled={!canWrite || busy}/></TableCell><TableCell><Input aria-label={`Custos previstos ${name} ${month}`} type="number" min="0" step="0.01" className="w-40" value={costs} onChange={e => setCosts(e.target.value)} disabled={!canWrite || busy}/></TableCell><TableCell className="whitespace-nowrap font-mono">{brl(itemized)}</TableCell><TableCell className="whitespace-nowrap font-mono">{revenue.trim() && costs.trim() ? brl(Number(revenue) - Number(costs) - itemized) : "—"}</TableCell><TableCell className="whitespace-nowrap text-muted-foreground">{plan ? "Salvo" : "Sem plano"}</TableCell><TableCell><div className="flex gap-1"><Button variant="outline" size="icon" aria-label={`Salvar ${name} ${month}`} title="Salvar planejamento" disabled={!canWrite || busy} onClick={() => void save()}><Save className="size-4"/></Button>{plan && canWrite && <Button variant="ghost" size="icon" aria-label={`Remover ${name} ${month}`} title="Remover planejamento" disabled={busy} onClick={() => void remove()}><Trash2 className="size-4"/></Button>}</div></TableCell></TableRow>;
}