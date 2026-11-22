import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "@/components/ner/PageHeader";
import { useOrg } from "@/lib/org";
import { useOrgTable, useSave, type Row } from "@/lib/db";
import { useClientOptions } from "@/lib/options";
import { brl } from "@/lib/format";
import { STAGES, moveStage } from "@/lib/pipeline";

export const Route = createFileRoute("/_authenticated/pipeline")({
  head: () => ({ meta: [{ title: "Pipeline Comercial — NER AGENCY OS" }, { name: "description", content: "Funil de oportunidades." }, { property: "og:title", content: "Pipeline Comercial — NER AGENCY OS" }, { property: "og:description", content: "Funil de oportunidades." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const { org, fullName } = useOrg();
  const { data = [] } = useOrgTable("opportunities", org?.id);
  const save = useSave("opportunities");
  const clients = useClientOptions();
  const [form, setForm] = useState<{ name: string; client_id: string; value: string; responsible: string } | null>(null);

  const move = (o: Row<"opportunities">, dir: -1 | 1) => {
    const next = moveStage(o.stage, dir);
    if (!next) return;
    const history = Array.isArray(o.history) ? o.history : [];
    save.mutate({ id: o.id, ...next, history: [...history, { stage: next.stage, changedAt: new Date().toISOString(), changedBy: fullName }] });
  };

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || !org) return;
    await save.mutateAsync({
      organization_id: org.id, name: form.name, client_id: form.client_id || null, value: Number(form.value || 0),
      responsible: form.responsible || fullName, stage: STAGES[0].name, probability: STAGES[0].probability,
      history: [{ stage: STAGES[0].name, changedAt: new Date().toISOString(), changedBy: fullName }],
    });
    setForm(null);
  };

  const total = data.filter((o) => o.stage !== "Ganho" && o.stage !== "Perdido").reduce((s, o) => s + Number(o.value) * (o.probability / 100), 0);

  return (
    <div>
      <PageHeader
        title="Pipeline Comercial"
        subtitle={`Receita ponderada em aberto: ${brl(total)}`}
        actions={<Button variant="brand" onClick={() => setForm({ name: "", client_id: "", value: "", responsible: "" })}><Plus /> Nova oportunidade</Button>}
      />
      <div className="flex gap-4 overflow-x-auto pb-4">
        {STAGES.map((s) => {
          const items = data.filter((o) => o.stage === s.name);
          return (
            <div key={s.name} className="w-64 shrink-0 rounded-xl border bg-card/50 p-3">
              <div className="mb-3 flex items-center justify-between px-1">
                <p className="text-sm font-semibold">{s.name}</p>
                <span className="font-mono text-xs text-muted-foreground">{items.length}</span>
              </div>
              <p className="mb-3 px-1 font-mono text-xs text-primary">{brl(items.reduce((a, o) => a + Number(o.value), 0))}</p>
              <div className="space-y-2">
                {items.map((o) => (
                  <div key={o.id} className="rounded-lg border bg-card p-3">
                    <p className="text-sm font-medium leading-snug">{o.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{clients.label(o.client_id)} · {o.responsible}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="font-mono text-sm">{brl(o.value)}</span>
                      <span className="font-mono text-[11px] text-muted-foreground">{o.probability}%</span>
                    </div>
                    <div className="mt-2 flex justify-between">
                      <Button size="icon" variant="ghost" className="size-7" aria-label="Voltar etapa" disabled={!moveStage(o.stage, -1)} onClick={() => move(o, -1)}><ChevronLeft /></Button>
                      <Button size="icon" variant="ghost" className="size-7" aria-label="Avançar etapa" disabled={!moveStage(o.stage, 1)} onClick={() => move(o, 1)}><ChevronRight /></Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Nova oportunidade</DialogTitle></DialogHeader>
          {form && (
            <form onSubmit={create} className="space-y-4">
              <div className="space-y-1.5"><Label htmlFor="n">Nome</Label><Input id="n" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="space-y-1.5">
                <Label htmlFor="c">Cliente</Label>
                <select id="c" value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })} className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                  <option value="">—</option>
                  {clients.options.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
              <div className="space-y-1.5"><Label htmlFor="v">Valor (R$)</Label><Input id="v" type="number" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} /></div>
              <div className="space-y-1.5"><Label htmlFor="r">Responsável</Label><Input id="r" placeholder={fullName} value={form.responsible} onChange={(e) => setForm({ ...form, responsible: e.target.value })} /></div>
              <DialogFooter><Button type="submit" variant="brand">Criar</Button></DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
