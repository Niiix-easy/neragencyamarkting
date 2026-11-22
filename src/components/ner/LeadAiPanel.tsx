import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { assessLead, type LeadAssessment } from "@/lib/lead-ai.functions";
import { useOrg } from "@/lib/org";
import type { Row } from "@/lib/db";
import { QualificationReview } from "./QualificationReview";

export function LeadAiPanel({ lead, onClose }: { lead: Row<"leads"> | null; onClose: () => void }) {
  const { userId, fullName } = useOrg();
  const qc = useQueryClient();
  const [body, setBody] = useState("");
  const assess = useServerFn(assessLead);

  const notes = useQuery({
    queryKey: ["lead_notes", lead?.id],
    enabled: !!lead,
    queryFn: async () => (await supabase.from("lead_notes").select("*").eq("lead_id", lead!.id).order("created_at", { ascending: false })).data ?? [],
  });

  const addNote = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("lead_notes").insert({ lead_id: lead!.id, organization_id: lead!.organization_id, body: body.trim(), author_name: fullName });
      if (error) throw error;
    },
    onSuccess: () => { setBody(""); qc.invalidateQueries({ queryKey: ["lead_notes"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const run = useMutation({
    mutationFn: async () => assess({ data: { leadId: lead!.id } }),
    onSuccess: (r) => {
      if ("error" in r && r.error) return void toast.error(r.error);
      toast.success("Avaliação gerada");
      qc.invalidateQueries({ queryKey: ["leads"] });
    },
    onError: () => toast.error("Não foi possível gerar a avaliação agora."),
  });

  const latest = (run.data && "assessment" in run.data ? run.data.assessment : null) ?? (lead?.ai_assessment as LeadAssessment | null);

  return (
    <Sheet open={!!lead} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader><SheetTitle>{lead?.name}</SheetTitle></SheetHeader>
        <p className="px-4 text-sm text-muted-foreground">{lead?.company ?? "—"} · {lead?.source ?? "sem origem"}</p>

        <div className="space-y-6 p-4">
          <section>
            <h3 className="mb-2 text-sm font-semibold">Notas da equipe</h3>
            <form onSubmit={(e) => { e.preventDefault(); if (body.trim()) addNote.mutate(); }} className="space-y-2">
              <Textarea aria-label="Nova nota" placeholder="Ex.: Reunião feita, orçamento de R$ 20 mil/mês, decisor é o CMO, quer começar em janeiro…" value={body} maxLength={5000} onChange={(e) => setBody(e.target.value)} />
              <Button type="submit" size="sm" variant="outline" disabled={!body.trim() || addNote.isPending}>Adicionar nota</Button>
            </form>
            <ul className="mt-3 space-y-2">
              {(notes.data ?? []).map((n) => (
                <li key={n.id} className="rounded-lg border bg-card p-3 text-sm">
                  <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{n.author_name ?? "Equipe"} · {new Date(n.created_at).toLocaleString("pt-BR")}</span>
                    {n.author_id === userId && (
                      <button type="button" aria-label="Apagar nota" onClick={async () => { await supabase.from("lead_notes").delete().eq("id", n.id); qc.invalidateQueries({ queryKey: ["lead_notes"] }); }}>
                        <Trash2 className="size-3.5 text-destructive" />
                      </button>
                    )}
                  </div>
                  <p className="whitespace-pre-wrap">{n.body}</p>
                </li>
              ))}
              {notes.data?.length === 0 && <li className="text-sm text-muted-foreground">Nenhuma nota ainda.</li>}
            </ul>
          </section>

          <section className="rounded-xl border border-primary/30 bg-primary/5 p-4">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="size-4 text-primary" /> Avaliação de qualificação</h3>
              <Button size="sm" variant="brand" disabled={run.isPending || !notes.data?.length} onClick={() => run.mutate()}>
                {run.isPending ? "Analisando…" : latest ? "Reavaliar" : "Avaliar com IA"}
              </Button>
            </div>
            {!latest && <p className="mt-3 text-sm text-muted-foreground">Adicione notas e gere uma avaliação com próximos passos.</p>}
            {latest && (
              <div className="mt-4 space-y-4 text-sm">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-3xl font-semibold text-primary">{latest.score}</span>
                  <span className="rounded-full border px-2 py-0.5 text-xs">{latest.classification}</span>
                </div>
                <p>{latest.summary}</p>
                {latest.strengths.length > 0 && <div><p className="text-xs font-semibold uppercase text-success">Pontos fortes</p><ul className="ml-4 list-disc">{latest.strengths.map((s) => <li key={s}>{s}</li>)}</ul></div>}
                {latest.risks.length > 0 && <div><p className="text-xs font-semibold uppercase text-warning">Riscos</p><ul className="ml-4 list-disc">{latest.risks.map((s) => <li key={s}>{s}</li>)}</ul></div>}
                <div>
                  <p className="text-xs font-semibold uppercase text-primary">Próximos passos</p>
                  <ol className="mt-1 space-y-2">
                    {latest.next_steps.map((s, i) => (
                      <li key={i} className="rounded-lg border bg-card p-2.5"><p className="font-medium">{i + 1}. {s.action}</p><p className="text-xs text-muted-foreground">{s.owner} · {s.deadline}</p></li>
                    ))}
                  </ol>
                </div>
              </div>
            )}
          </section>
          {lead && <QualificationReview key={`${lead.id}-${lead.ai_assessed_at ?? ""}`} lead={lead} />}
        </div>
      </SheetContent>
    </Sheet>
  );
}
