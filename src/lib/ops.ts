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

type P = { id: string; budget: number | string; status: string; due_date: string | null };
type T = { project_id: string | null; status: string; due_date: string | null };
type H = { project_id: string | null; hours: number | string; hourly_rate: number | string };
const DONE = ["Concluído", "Concluída", "Cancelado"];

/** Saldo do projeto = orçamento − custo das horas lançadas; progresso = tarefas concluídas / total. */
export function projectBalance(p: P, tasks: T[], hours: H[], today = new Date().toISOString().slice(0, 10)) {
  const ts = tasks.filter((t) => t.project_id === p.id);
  const hs = hours.filter((h) => h.project_id === p.id);
  const cost = hs.reduce((s, h) => s + n(h.hours) * n(h.hourly_rate), 0);
  const done = ts.filter((t) => DONE.includes(t.status)).length;
  return {
    hours: hs.reduce((s, h) => s + n(h.hours), 0),
    cost,
    balance: n(p.budget) - cost,
    tasks: ts.length,
    done,
    progress: ts.length ? Math.round((done / ts.length) * 100) : 0,
    lateTasks: ts.filter((t) => isLate(t.status, t.due_date, today)).length,
    late: isLate(p.status, p.due_date, today),
  };
}

type L = { status: string; ai_score: number | null; qualification: unknown; ai_assessment: unknown; created_at: string };
/** Lead frio: classificado Frio, pontuação < 40, ou "Novo" há mais de 30 dias. Convertidos/perdidos ficam fora. */
export function isColdLead(l: L, today = new Date().toISOString().slice(0, 10)) {
  if (l.status === "Convertido" || l.status === "Perdido") return false;
  const q = (l.qualification ?? l.ai_assessment) as { classification?: string; score?: number } | null;
  const score = q?.score ?? l.ai_score;
  if (q?.classification === "Frio" || (score != null && score < 40)) return true;
  const age = (Date.parse(today) - Date.parse(l.created_at.slice(0, 10))) / 86400000;
  return l.status === "Novo" && age > 30;
}

/** Lead quente: classificado Quente ou pontuação ≥ 70, ainda não perdido. */
export function isHotLead(l: { status: string; ai_score: number | null; qualification: unknown; ai_assessment: unknown }) {
  if (l.status === "Perdido") return false;
  const q = (l.qualification ?? l.ai_assessment) as { classification?: string; score?: number } | null;
  const score = q?.score ?? l.ai_score;
  return q?.classification === "Quente" || (score != null && score >= 70);
}

/** KPIs do mês (AAAA-MM): receita = pagamentos recebidos no mês; tarefas concluídas no mês; leads quentes atuais. */
export function monthKpis(month: string, payments: { amount: number | string; paid_at: string }[], leads: Parameters<typeof isHotLead>[0][], tasks: { completed_at: string | null }[]) {
  return {
    revenue: payments.filter((p) => p.paid_at.slice(0, 7) === month).reduce((s, p) => s + n(p.amount), 0),
    hotLeads: leads.filter(isHotLead).length,
    tasksDone: tasks.filter((t) => t.completed_at?.slice(0, 7) === month).length,
  };
}

export const pct = (value: number, target: number) => (target > 0 ? Math.min(100, Math.round((value / target) * 100)) : 0);
