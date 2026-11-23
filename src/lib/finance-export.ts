import { financeSummary } from "./finance";

export type ExportRec = { organization_id: string; description: string; client_name: string; due_date: string | null; amount: number | string; paid_amount: number | string; status: string };
export type ExportPay = { organization_id: string; supplier: string; category: string | null; due_date: string | null; amount: number | string; status: string; paid_amount?: number | string | null };
export type ExportCom = { organization_id: string; responsible: string; client_name: string | null; created_at: string; commission_value: number | string; status: string };
export type ExportPayment = { organization_id: string; charge: string; paid_at: string; method: string | null; reference: string | null; amount: number | string };
export type ExportData = { orgNames: Record<string, string>; from: string; to: string; receivables: ExportRec[]; payables: ExportPay[]; commissions: ExportCom[]; payments?: ExportPayment[] };

/** Período inclusivo; lançamentos sem data ficam fora quando há filtro. */
export function inPeriod(date: string | null, from: string, to: string) {
  if (!from && !to) return true;
  if (!date) return false;
  const d = date.slice(0, 10);
  return (!from || d >= from) && (!to || d <= to);
}

const money = (v: number | string) => Number(v || 0).toFixed(2).replace(".", ",");
export function csvCell(value: string) {
  const numeric = /^-?\d+(?:,\d+)?$/.test(value);
  const safe = !numeric && (/^[\s\u0000-\u001f]*[=+\-@]/.test(value) || /^[\t\r\n]/.test(value)) ? `'${value}` : value;
  return /[;"\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function buildSummary(d: ExportData) {
  return financeSummary(d.receivables, d.payables, d.commissions);
}

/** CSV no padrão brasileiro (Excel): separador ";" e vírgula decimal. */
export function buildCsv(d: ExportData): string {
  const s = buildSummary(d);
  const org = (id: string) => d.orgNames[id] ?? id;
  const lines: string[][] = [
    ["Relatório financeiro NER AGENCY OS"],
    ["Período", `${d.from || "início"} a ${d.to || "hoje"}`],
    [],
    ["Resumo", "Valor (R$)"],
    ["Recebido", money(s.received)], ["A receber", money(s.toReceive)], ["Em atraso", money(s.overdue)],
    ["Pago", money(s.paid)], ["A pagar", money(s.toPay)], ["Comissões", money(s.commissions)], ["Resultado realizado", money(s.result)],
    [],
    ["Recebíveis"], ["Organização", "Descrição", "Cliente", "Vencimento", "Valor", "Pago", "Status"],
    ...d.receivables.map((r) => [org(r.organization_id), r.description, r.client_name, r.due_date ?? "", money(r.amount), money(r.paid_amount), r.status]),
    [],
    ["Pagáveis"], ["Organização", "Fornecedor", "Categoria", "Vencimento", "Valor", "Pago", "Status"],
    ...d.payables.map((p) => [org(p.organization_id), p.supplier, p.category ?? "", p.due_date ?? "", money(p.amount), money(p.paid_amount ?? (p.status === "Pago" ? p.amount : 0)), p.status]),
    [],
    ["Comissões"], ["Organização", "Responsável", "Cliente", "Data", "Valor", "Status"],
    ...d.commissions.map((c) => [org(c.organization_id), c.responsible, c.client_name ?? "", c.created_at.slice(0, 10), money(c.commission_value), c.status]),
    [],
    ["Pagamentos recebidos no período"], ["Organização", "Cobrança", "Data", "Forma", "Referência", "Valor"],
    ...(d.payments ?? []).map((p) => [org(p.organization_id), p.charge, p.paid_at, p.method ?? "", p.reference ?? "", money(p.amount)]),
    ["Total de pagamentos", "", "", "", "", money((d.payments ?? []).reduce((t, p) => t + Number(p.amount || 0), 0))],
  ];
  return "\uFEFF" + lines.map((l) => l.map((v) => csvCell(String(v))).join(";")).join("\r\n");
}
