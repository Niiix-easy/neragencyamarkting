import type { UnitData } from "./unit-report";
export function costCategories(month: string, ids: string[], data: UnitData, today = new Date().toISOString().slice(0, 10)) {
  const units = new Set(ids);
  const revenue = data.payments.filter(p => units.has(p.organization_id) && p.paid_at <= today && p.paid_at.slice(0, 7) === month).reduce((s, p) => s + Number(p.amount), 0);
  const groups = new Map<string, { category: string; paid: number; planned: number }>();
  const group = (name: string | null) => { const category = name?.trim() || "Sem categoria"; let row = groups.get(category); if (!row) { row = { category, paid: 0, planned: 0 }; groups.set(category, row); } return row; };
  for (const p of data.payable_payments) {
    if (!units.has(p.organization_id) || p.paid_at > today || p.paid_at.slice(0, 7) !== month) continue;
    const payable = data.payables.find(r => r.id === p.payable_id && r.organization_id === p.organization_id);
    group(payable?.category ?? null).paid += Number(p.amount);
  }
  for (const p of data.expense_plans) { if (units.has(p.organization_id) && p.status !== "Cancelado" && p.due_date.slice(0, 7) === month) group(p.category).planned += Number(p.amount); }
  let plannedRevenue = 0;
  let hasPlan = false;
  for (const p of data.financial_plans) { if (units.has(p.organization_id) && p.month === month) { hasPlan = true; plannedRevenue += Number(p.revenue); group("Custos-base sem categoria").planned += Number(p.costs); } }
  const paid = [...groups.values()].reduce((s, g) => s + g.paid, 0);
  const planned = [...groups.values()].reduce((s, g) => s + g.planned, 0);
  const rows = [...groups.values()].sort((a, b) => b.paid - a.paid || a.category.localeCompare(b.category)).map(g => ({ ...g, difference: g.paid - g.planned, allocatedRevenue: paid > 0 ? revenue * g.paid / paid : null, allocatedProfit: paid > 0 ? (revenue - paid) * g.paid / paid : null, allocatedPlannedProfit: hasPlan && planned > 0 ? (plannedRevenue - planned) * g.planned / planned : null }));
  return { rows, revenue, paid, profit: revenue - paid, planned, plannedRevenue: hasPlan ? plannedRevenue : null, plannedProfit: hasPlan ? plannedRevenue - planned : null };
}