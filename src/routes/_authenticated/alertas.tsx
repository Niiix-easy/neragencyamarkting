import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { BellRing, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, StatCard } from "@/components/ner/PageHeader";
import { MonthlyFilters } from "@/components/ner/MonthlyFilters";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useUnitReport } from "@/lib/unit-report-query";
import { unitReport } from "@/lib/unit-report";
import { goalAlerts } from "@/lib/alerts";
import { brl } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/alertas")({
  head: () => ({ meta: [{ title: "Alertas de metas — NER AGENCY OS" }, { name: "description", content: "Notificações por unidade quando receita e tarefas se aproximam ou atingem a meta do mês." }, { property: "og:title", content: "Alertas de metas — NER AGENCY OS" }, { property: "og:description", content: "Saiba quando cada unidade chega perto da meta." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});
function Page() {
  const q = useUnitReport();
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [unit, setUnit] = useState("all");
  const units = q.units.filter(u => unit === "all" || u.id === unit);
  const groups = units.map(u => { const r = unitReport(u.id, month, q.data); return { unit: u, alerts: goalAlerts(u.name, r.kpis, r.goal), hasGoal: !!r.goal }; });
  const all = groups.flatMap(g => g.alerts);
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (q.isLoading) return;
    const keys = all.map(a => `${month}|${a.unit}|${a.metric}|${a.level}`);
    if (seen.current) for (const a of all) { const k = `${month}|${a.unit}|${a.metric}|${a.level}`; if (!seen.current.has(k)) toast(a.level === "atingida" ? `${a.unit}: meta de ${a.metric.toLowerCase()} atingida` : `${a.unit}: ${a.metric.toLowerCase()} em ${a.percent}% da meta`); }
    seen.current = new Set([...(seen.current ?? []), ...keys]);
  }, [all.map(a => `${a.unit}${a.metric}${a.level}`).join(), month, q.isLoading]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!q.units.length) return <p>Seu perfil não tem acesso aos alertas das unidades.</p>;
  const fmt = (m: string, v: number) => (m === "Receita" ? brl(v) : String(v));
  return <div>
    <PageHeader title="Alertas de metas" subtitle="Aviso a partir de 80% da meta do mês · atualização automática" actions={<MonthlyFilters month={month} onMonth={setMonth} unit={unit} onUnit={setUnit} units={q.units}/>}/>
    {q.isError ? <p role="alert">Não foi possível carregar os alertas.</p> : q.isLoading ? <p role="status">Carregando alertas…</p> : <>
      <div className="mb-6 grid gap-4 sm:grid-cols-3"><StatCard label="Alertas ativos" value={String(all.length)}/><StatCard label="Perto da meta" value={String(all.filter(a => a.level === "proxima").length)} tone="warning"/><StatCard label="Metas atingidas" value={String(all.filter(a => a.level === "atingida").length)} tone="success"/></div>
      {groups.map(g => <section key={g.unit.id} aria-label={`Alertas ${g.unit.name}`} className="mt-6 border-t pt-6"><h2 className="mb-4 text-xl font-semibold">{g.unit.name}</h2>
        {!g.hasGoal ? <p className="text-muted-foreground">Sem meta definida para este mês. <Link className="text-primary underline" to="/metas">Definir metas</Link></p> : !g.alerts.length ? <p className="text-muted-foreground">Nenhuma métrica chegou a 80% da meta ainda.</p> :
        <ul className="grid gap-3 sm:grid-cols-2">{g.alerts.map(a => <li key={a.metric} role="status" className={`rounded-lg border p-4 ${a.level === "atingida" ? "border-success/50" : "border-warning/50"}`}><p className={`flex items-center gap-2 font-medium ${a.level === "atingida" ? "text-success" : "text-warning"}`}>{a.level === "atingida" ? <CheckCircle2 className="size-4"/> : <BellRing className="size-4"/>}{a.metric}: {a.level === "atingida" ? "meta atingida" : "perto da meta"}</p><p className="my-2 font-mono text-sm">{fmt(a.metric, a.value)} / {fmt(a.metric, a.target)} · {a.percent}%</p><Progress aria-label={`${a.metric} ${g.unit.name}`} value={Math.min(100, a.percent)}/></li>)}</ul>}
      </section>)}
      <div className="mt-6 flex flex-wrap gap-2"><Button asChild variant="outline"><Link to="/metas">Metas por unidade</Link></Button><Button asChild variant="outline"><Link to="/gestor">Painel do gestor</Link></Button></div>
    </>}
  </div>;
}
