/** Regras de operação e cobrança (espelham os gatilhos do banco). */
export type Step = { action: string; owner: string; deadline: string };

const n = (v: number | string | null | undefined) => Number(v || 0);

/** Status da cobrança após pagamentos — igual ao gatilho sync_receivable_payments. */
export function chargeStatus(amount: number | string, paid: number | string, current = "Pendente") {
  if (current === "Cancelado") return "Cancelado";
  if (n(paid) >= n(amount) && n(amount) > 0) return "Pago";
  if (n(paid) > 0) return "Parcial";
  return "Pendente";
}

/** Status exibido: pendências com vencimento passado aparecem como "Vencido". */
export function displayChargeStatus(status: string, due: string | null, today = new Date().toISOString().slice(0, 10)) {
  if ((status === "Pendente" || status === "Parcial" || status === "Atrasado") && due && due < today) return "Vencido";
  return status;
}

/** Item com prazo passado e ainda aberto. */
export function isLate(status: string, due: string | null, today = new Date().toISOString().slice(0, 10)) {
  return !!due && due < today && !["Concluído", "Concluída", "Resolvido", "Fechado", "Cancelado"].includes(status);
}

/** Converte prazos do plano ("7 dias", "2 semanas", "2026-12-01") em data. */
export function deadlineToDate(deadline: string, from = new Date()) {
  const iso = deadline.match(/\d{4}-\d{2}-\d{2}/);
  if (iso) return iso[0];
  const m = deadline.toLowerCase().match(/(\d+)\s*(dia|semana|m[eê]s)/);
  const d = new Date(from);
  if (m && m[2]) {
    const k = Number(m[1]);
    if (m[2].startsWith("dia")) d.setDate(d.getDate() + k);
    else if (m[2].startsWith("semana")) d.setDate(d.getDate() + k * 7);
    else d.setMonth(d.getMonth() + k);
  } else if (/amanh/.test(deadline.toLowerCase())) d.setDate(d.getDate() + 1);
  else d.setDate(d.getDate() + 7);
  return d.toISOString().slice(0, 10);
}

export function planToTasks(steps: Step[], lead: { id: string; organization_id: string }, from = new Date()) {
  return steps.filter((s) => s.action.trim()).map((s) => ({
    organization_id: lead.organization_id,
    lead_id: lead.id,
    title: s.action.trim(),
    responsible: s.owner || null,
    due_date: deadlineToDate(s.deadline, from),
    status: "A fazer",
    priority: "Alta",
    description: "Gerado do plano de ação aprovado",
  }));
}
