import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateResponse, GatewayError, PaymentRequiredError, RateLimitError } from "@lovable.dev/ai-gateway";

export type LeadAssessment = {
  score: number;
  classification: "Quente" | "Morno" | "Frio";
  summary: string;
  strengths: string[];
  risks: string[];
  next_steps: { action: string; owner: string; deadline: string }[];
};

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["score", "classification", "summary", "strengths", "risks", "next_steps"],
  properties: {
    score: { type: "integer", description: "0 a 100" },
    classification: { type: "string", enum: ["Quente", "Morno", "Frio"] },
    summary: { type: "string" },
    strengths: { type: "array", items: { type: "string" } },
    risks: { type: "array", items: { type: "string" } },
    next_steps: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["action", "owner", "deadline"],
        properties: { action: { type: "string" }, owner: { type: "string" }, deadline: { type: "string" } },
      },
    },
  },
} as const;

export const assessLead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { leadId: string }) => {
    if (!d || typeof d.leadId !== "string" || !d.leadId) throw new Error("lead inválido");
    return d;
  })
  .handler(async ({ data, context }) => {
    const sb = context.supabase;
    // RLS: only org staff can read the lead and its notes.
    const { data: lead } = await sb.from("leads").select("*").eq("id", data.leadId).maybeSingle();
    if (!lead) return { error: "Lead não encontrado ou sem permissão." };
    const { data: notes } = await sb.from("lead_notes").select("author_name, body, created_at").eq("lead_id", lead.id).order("created_at");
    if (!notes?.length) return { error: "Adicione pelo menos uma nota antes de avaliar." };

    const context_text = [
      `Lead: ${lead.name} | Empresa: ${lead.company ?? "-"} | Segmento: ${lead.segment ?? "-"}`,
      `Origem: ${lead.source ?? "-"} | Campanha: ${lead.utm_campaign ?? "-"} | Valor estimado: R$ ${lead.estimated_value} | Status: ${lead.status}`,
      "Notas da equipe:",
      ...notes.map((n) => `- [${new Date(n.created_at).toLocaleDateString("pt-BR")} · ${n.author_name ?? "equipe"}] ${n.body}`),
    ].join("\n");

    try {
      const res = await generateResponse({
        model: "openai/gpt-6-astra",
        instructions:
          "Você é um consultor comercial sênior de uma agência de marketing de performance (NER Agency). Avalie a qualificação do lead (fit, orçamento, urgência, autoridade de decisão) com base apenas nos dados e notas. Responda em português do Brasil. Próximos passos devem ser concretos e acionáveis, com responsável sugerido (ex.: Comercial, Gestor de Tráfego) e prazo relativo (ex.: 'em 2 dias').",
        input: [{ role: "user", content: context_text }],
        text: { format: { type: "json_schema", name: "lead_assessment", strict: true, schema: SCHEMA } },
      });
      const text = res.output
        .flatMap((o) => (o.type === "message" ? o.content : []))
        .map((c) => (c.type === "output_text" ? c.text : ""))
        .join("");
      const a = JSON.parse(text) as LeadAssessment;
      a.score = Math.max(0, Math.min(100, Math.round(a.score)));
      const { error } = await sb.from("leads").update({ ai_score: a.score, ai_assessment: a, ai_assessed_at: new Date().toISOString() }).eq("id", lead.id);
      if (error) return { error: "Sem permissão para salvar a avaliação." };
      return { assessment: a };
    } catch (e) {
      console.error("assessLead failed", e instanceof GatewayError ? { code: e.code, ids: e.ids } : e);
      if (e instanceof PaymentRequiredError) return { error: "Créditos de IA esgotados. Adicione créditos para continuar." };
      if (e instanceof RateLimitError) return { error: "Muitas avaliações seguidas. Tente em instantes." };
      return { error: "Não foi possível gerar a avaliação agora." };
    }
  });
