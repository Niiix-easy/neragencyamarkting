type Rec = { amount: number | string; paid_amount: number | string; status: string; due_date: string | null };
type Pay = { amount: number | string; status: string; due_date: string | null; paid_amount?: number | string | null };
type Com = { commission_value: number | string; status: string };

const n = (v: number | string) => Number(v || 0);

/** P&L consolidado: recebido − pago; previsto inclui pendências. */
export function financeSummary(recs: Rec[], pays: Pay[], coms: Com[], today = new Date().toISOString().slice(0, 10)) {
  const received = recs.reduce((s, r) => s + n(r.paid_amount), 0);
  const toReceive = recs.filter((r) => r.status !== "Pago" && r.status !== "Cancelado").reduce((s, r) => s + n(r.amount) - n(r.paid_amount), 0);
  const overdue = recs.filter((r) => r.status !== "Pago" && r.status !== "Cancelado" && r.due_date && r.due_date < today).reduce((s, r) => s + n(r.amount) - n(r.paid_amount), 0);
  const paidOf = (p: Pay) => (p.paid_amount != null ? n(p.paid_amount) : p.status === "Pago" ? n(p.amount) : 0);
  const paid = pays.reduce((s, p) => s + paidOf(p), 0);
  const toPay = pays.filter((p) => p.status !== "Pago" && p.status !== "Cancelado").reduce((s, p) => s + n(p.amount) - paidOf(p), 0);
  const commissions = coms.filter((c) => c.status !== "Cancelado").reduce((s, c) => s + n(c.commission_value), 0);
  return { received, toReceive, overdue, paid, toPay, commissions, result: received - paid, forecast: received + toReceive - paid - toPay - commissions };
}
