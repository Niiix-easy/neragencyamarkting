import type { UnitData } from "@/lib/unit-report";
import { projectDelivery } from "@/lib/project-delivery";
import { brl } from "@/lib/format";
import { StatCard } from "./PageHeader";
import { Progress } from "@/components/ui/progress";

export function UnitProjectDelivery({ data, units }: { data: UnitData; units: { id: string; name: string }[] }) {
  return <section className="mt-8 border-t pt-6" aria-label="Orçamento e entregas por unidade">
    <h2 className="mb-5 text-lg font-semibold">Orçamento e entregas por unidade</h2>
    {units.map(unit => {
      const projects = data.projects.filter(p => p.organization_id === unit.id && p.status !== "Cancelado");
      const rows = projects.map(project => ({ project, ...projectDelivery(project, data.deliverables) }));
      return <div key={unit.id} className="mb-8 min-w-0">
        <h3 className="mb-3 font-semibold">{unit.name}</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard label="Orçamento dos projetos" value={brl(projects.reduce((s, p) => s + Number(p.budget), 0))}/>
          <StatCard label="Entregas concluídas" value={String(rows.reduce((s, p) => s + p.delivered.length, 0))} tone="success"/>
          <StatCard label="Entregas pendentes" value={String(rows.reduce((s, p) => s + p.pending.length, 0))} tone="warning"/>
        </div>
        {!rows.length ? <p className="mt-4 text-sm text-muted-foreground">Nenhum projeto nesta unidade.</p> : <div className="mt-4 grid gap-4 lg:grid-cols-2">{rows.map(row => <article key={row.project.id} aria-label={`Entregas ${row.project.name}`} className="min-w-0 rounded-md border bg-card p-4">
          <div className="flex flex-wrap justify-between gap-2"><h4 className="font-medium">{row.project.name}</h4><span className="text-sm text-muted-foreground">{row.project.status}</span></div>
          <p className="my-3 font-mono text-sm">Orçamento · {brl(Number(row.project.budget))}</p>
          <Progress value={row.percent} aria-label={`Entregas concluídas de ${row.project.name}`}/>
          <p className="mt-2 text-sm text-muted-foreground">{row.delivered.length} de {row.delivered.length + row.pending.length} entregas · {row.percent}%</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">{[{ label: "Entregue", items: row.delivered, empty: "Nenhuma entrega concluída" }, { label: "Falta entregar", items: row.pending, empty: "Nenhuma pendência" }].map(group => <div key={group.label}><h5 className="mb-2 text-sm font-medium">{group.label}</h5>{group.items.length ? <ul className="space-y-2 text-sm text-muted-foreground">{group.items.map(item => <li key={item.id} className="break-words">{item.title}<span className="block text-xs">{item.status} · {item.due_date ? new Date(`${item.due_date.slice(0, 10)}T12:00:00Z`).toLocaleDateString("pt-BR", { timeZone: "UTC" }) : "Sem prazo"}</span></li>)}</ul> : <p className="text-sm text-muted-foreground">{group.empty}</p>}</div>)}</div>
        </article>)}</div>}
      </div>;
    })}
  </section>;
}