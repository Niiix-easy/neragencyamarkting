import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ClipboardCheck, Plus, Trash2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "./PageHeader";
import type { LeadAssessment } from "@/lib/lead-ai.functions";
import type { Row } from "@/lib/db";
import type { Json } from "@/integrations/supabase/types";
import { useOrg } from "@/lib/org";
import { planToTasks } from "@/lib/ops";

const CLASSES: LeadAssessment["classification"][] = ["Quente", "Morno", "Frio"];
const empty = (): LeadAssessment => ({ score: 50, classification: "Morno", summary: "", strengths: [], risks: [], next_steps: [{ action: "", owner: "", deadline: "7 dias" }] });
const lines = (v: string) => v.split("\n").map((s) => s.trim()).filter(Boolean);

export function QualificationReview({ lead: initial }: { lead: Row<"leads"> }) {
  const fresh = useQuery({
    queryKey: ["leads", "one", initial.id],
    queryFn: async () => (await supabase.from("leads").select("*").eq("id", initial.id).maybeSingle()).data,
  });
  const lead = fresh.data ?? initial;
  const { can, fullName } = useOrg();
  const qc = useQueryClient();
  const ai = lead.ai_assessment as LeadAssessment | null;
  const [plan, setPlan] = useState<LeadAssessment>(() => (lead.qualification as LeadAssessment | null) ?? ai ?? empty());
  const [strengths, setStrengths] = useState(plan.strengths.join("\n"));
  const [risks, setRisks] = useState(plan.risks.join("\n"));
  const status = lead.qualification_status;
  const canApprove = can("approve");

  useEffect(() => {
    const p = (lead.qualification as LeadAssessment | null) ?? ai ?? empty();
    setPlan(p); setStrengths(p.strengths.join("\n")); setRisks(p.risks.join("\n"));
  }, [lead.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const current = (): LeadAssessment => ({ ...plan, score: Math.max(0, Math.min(100, Math.round(plan.score))), strengths: lines(strengths), risks: lines(risks), next_steps: plan.next_steps.filter((s) => s.action.trim()) });

  const save = useMutation({
    mutationFn: async (next: "Em revisão" | "Aprovado" | "Reprovado") => {
      const q = current();
      if (!q.summary.trim() || !q.next_steps.length) throw new Error("Preencha o resumo e ao menos um próximo passo.");
      const patch = { qualification: q as unknown as Json, qualification_status: next, ...(next !== "Em revisão" ? { qualification_reviewed_by: fullName, qualification_reviewed_at: new Date().toISOString() } : {}) };
      const { error } = await supabase.from("leads").update(patch).eq("id", lead.id);
      if (error) throw error;
      if (next === "Aprovado") {
        const { error: e2 } = await supabase.from("tasks").insert(planToTasks(q.next_steps, lead));
        if (e2) throw e2;
      }
      return next;
    },
    onSuccess: (next) => {
      toast.success(next === "Aprovado" ? "Plano aprovado — tarefas criadas" : next === "Reprovado" ? "Plano reprovado" : "Enviado para revisão do gerente");
      qc.invalidateQueries({ queryKey: ["leads"] }); qc.invalidateQueries({ queryKey: ["tasks"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const setStep = (i: number, k: "action" | "owner" | "deadline", v: string) =>
    setPlan((p) => ({ ...p, next_steps: p.next_steps.map((s, j) => (j === i ? { ...s, [k]: v } : s)) }));

  return (
    <section className="rounded-xl border bg-card p-4" aria-label="Painel de qualificação">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><ClipboardCheck className="size-4 text-primary" /> Revisão do plano</h3>
        <StatusBadge value={status} />
      </div>
      {lead.qualification_reviewed_by && (status === "Aprovado" || status === "Reprovado") && (
        <p className="mb-3 text-xs text-muted-foreground">{status} por {lead.qualification_reviewed_by} em {new Date(lead.qualification_reviewed_at ?? "").toLocaleString("pt-BR")}</p>
      )}
      <div className="space-y-3 text-sm">
        {ai && <Button type="button" size="sm" variant="outline" onClick={() => { setPlan(ai); setStrengths(ai.strengths.join("\n")); setRisks(ai.risks.join("\n")); }}>Copiar avaliação da IA</Button>}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1"><Label htmlFor="q-score">Pontuação (0–100)</Label><Input id="q-score" type="number" min={0} max={100} value={plan.score} onChange={(e) => setPlan({ ...plan, score: Number(e.target.value) })} /></div>
          <div className="space-y-1"><Label htmlFor="q-class">Classificação</Label>
            <select id="q-class" value={plan.classification} onChange={(e) => setPlan({ ...plan, classification: e.target.value as LeadAssessment["classification"] })} className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
              {[...new Set([...CLASSES, plan.classification])].map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <div className="space-y-1"><Label htmlFor="q-sum">Resumo</Label><Textarea id="q-sum" value={plan.summary} onChange={(e) => setPlan({ ...plan, summary: e.target.value })} /></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1"><Label htmlFor="q-str">Pontos fortes (um por linha)</Label><Textarea id="q-str" value={strengths} onChange={(e) => setStrengths(e.target.value)} /></div>
          <div className="space-y-1"><Label htmlFor="q-risk">Riscos (um por linha)</Label><Textarea id="q-risk" value={risks} onChange={(e) => setRisks(e.target.value)} /></div>
        </div>
        <div className="space-y-2">
          <Label>Plano de ação — próximos passos</Label>
          {plan.next_steps.map((s, i) => (
            <div key={i} className="grid grid-cols-[1fr_auto] gap-2 rounded-lg border p-2">
              <div className="space-y-2">
                <Input aria-label={`Ação ${i + 1}`} placeholder="Ação" value={s.action} onChange={(e) => setStep(i, "action", e.target.value)} />
                <div className="grid grid-cols-2 gap-2">
                  <Input aria-label={`Responsável ${i + 1}`} placeholder="Responsável" value={s.owner} onChange={(e) => setStep(i, "owner", e.target.value)} />
                  <Input aria-label={`Prazo ${i + 1}`} placeholder="Prazo (ex.: 3 dias)" value={s.deadline} onChange={(e) => setStep(i, "deadline", e.target.value)} />
                </div>
              </div>
              <Button type="button" size="icon" variant="ghost" aria-label="Remover passo" onClick={() => setPlan({ ...plan, next_steps: plan.next_steps.filter((_, j) => j !== i) })}><Trash2 className="text-destructive" /></Button>
            </div>
          ))}
          <Button type="button" size="sm" variant="ghost" onClick={() => setPlan({ ...plan, next_steps: [...plan.next_steps, { action: "", owner: "", deadline: "7 dias" }] })}><Plus /> Adicionar passo</Button>
        </div>
        <div className="flex flex-wrap gap-2 pt-2">
          <Button type="button" variant="outline" disabled={save.isPending} onClick={() => save.mutate("Em revisão")}>Salvar e enviar para revisão</Button>
          {canApprove ? (
            <>
              <Button type="button" variant="brand" disabled={save.isPending} onClick={() => save.mutate("Aprovado")}><CheckCircle2 /> Aprovar plano</Button>
              <Button type="button" variant="ghost" disabled={save.isPending} onClick={() => save.mutate("Reprovado")}><XCircle className="text-destructive" /> Reprovar</Button>
            </>
          ) : <p className="self-center text-xs text-muted-foreground">Só o gerente (Administrador) aprova.</p>}
        </div>
        {canApprove && <p className="text-xs text-muted-foreground">Ao aprovar, cada próximo passo vira uma tarefa com prazo, ligada a este lead.</p>}
      </div>
    </section>
  );
}
