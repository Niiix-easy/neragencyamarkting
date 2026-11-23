import { describe, expect, it } from "vitest";
import { cashEfficiency, monthlyEfficiency } from "@/lib/efficiency";
import { emptyUnitData, type UnitData } from "@/lib/unit-report";

const units = [{ id: "a", name: "Matriz" }, { id: "b", name: "Filial" }];
const data: UnitData = { ...emptyUnitData,
  financial_plans: [{ id: "f", organization_id: "a", month: "2026-11", revenue: 1200, costs: 200 }],
  receivables: [{ id: "r", organization_id: "a", amount: 1000, created_at: "2026-11-01T15:00:00Z", due_date: "2026-11-10", status: "Parcial", paid_amount: 1000, paid_at: null, client_id: null, contract_id: null, description: "R", media_budget: null, payment_method: null, payment_ref: null }],
  payables: [{ id: "e", organization_id: "a", amount: 400, created_at: "2026-11-01", due_date: "2026-11-20", status: "Parcial", paid_amount: 100, paid_at: null, client_id: null, supplier: "S", category: "Software", description: null }],
  payments: [{ id: "p", organization_id: "a", receivable_id: "r", amount: 200, paid_at: "2026-11-06", created_at: "", method: null, reference: null }, { id: "p2", organization_id: "a", receivable_id: "r", amount: 600, paid_at: "2026-11-16", created_at: "", method: null, reference: null }, { id: "future", organization_id: "a", receivable_id: "r", amount: 200, paid_at: "2026-11-30", created_at: "", method: null, reference: null }],
  payable_payments: [{ id: "out", organization_id: "a", payable_id: "e", amount: 100, paid_at: "2026-11-11", created_at: "", method: null, reference: null }],
  projects: [{ id: "pr", organization_id: "a", name: "P", budget: 99999, status: "Em andamento", created_at: "", client_id: null, lead_id: null, description: null, due_date: null, responsible: null, priority: "Normal", start_date: null }],
  deliverables: [{ id: "d", organization_id: "a", project_id: "pr", title: "Página", status: "Concluído", due_date: "2026-11-15", created_at: "", kind: null, lead_id: null, link: null, responsible: null }, { id: "d2", organization_id: "a", project_id: "pr", title: "Anúncio", status: "Pendente", due_date: "2026-11-20", created_at: "", kind: null, lead_id: null, link: null, responsible: null }],
  project_goals: [{ id: "g", organization_id: "a", project_id: "pr", month: "2026-11", deliverables_target: 3, tasks_done_target: 0, created_at: "" }],
};
describe("planejamento e eficiência", () => {
  it("usa receita recebida e custos pagos sem monetizar orçamento ou entregas", () => {
    const row = monthlyEfficiency("2026-11", units, data, "2026-11-23")[0];
    expect(row?.revenue).toBe(800); expect(row?.costs).toBe(100); expect(row?.profit).toBe(700);
    expect(row?.margin).toBe(87.5); expect(row?.costPerDelivery).toBe(100);
    expect(row?.revenueDeviation).toBe(-400); expect(row?.profitDeviation).toBe(-300);
  });
  it("entregas usam vencimento e metas mensais; exclui canceladas e outras unidades", () => {
    const delivery = data.deliverables[0];
    if (!delivery) throw new Error("Entrega de teste ausente");
    const row = monthlyEfficiency("2026-11", units, { ...data, deliverables: [...data.deliverables, { ...delivery, id: "x", status: "Cancelado" }] }, "2026-11-23")[0];
    expect(row?.delivered.length).toBe(1); expect(row?.pending.length).toBe(1); expect(row?.deliveryRate).toBe(50); expect(row?.deliveryDeviation).toBe(-2);
    expect(monthlyEfficiency("2026-11", units, data, "2026-11-23")[1]?.revenue).toBe(0);
  });
  it("prazo é ponderado pelo valor de cada pagamento parcial, em dias UTC", () => {
    const row = cashEfficiency("2026-11", units, data, "2026-11-23")[0];
    expect(row?.receipts.averageDays).toBe(12.5); expect(row?.expenses.averageDays).toBe(10); expect(row?.cycle).toBe(2.5);
    expect(row?.receipts.delayDays).toBe(3.5); expect(row?.expenses.delayDays).toBe(-9);
  });
  it("saldo do cenário usa apenas pendências na data de corte, não paid_amount ou pagamentos futuros", () => {
    const row = cashEfficiency("2026-11", units, data, "2026-11-23")[0];
    expect(row?.receipts.open).toBe(200); expect(row?.expenses.open).toBe(300); expect(row?.netOpen).toBe(-100); expect(row?.balanceAfterOpen).toBe(600);
    expect(row?.receipts.overdue).toBe(200); expect(row?.expenses.overdue).toBe(300);
  });
  it("não inventa margem, custo por entrega ou prazo sem amostra", () => {
    const row = cashEfficiency("2026-11", units, emptyUnitData, "2026-11-23")[0];
    expect(row?.margin).toBeNull(); expect(row?.costPerDelivery).toBeNull(); expect(row?.cycle).toBeNull(); expect(row?.receipts.averageDays).toBeNull();
  });
  it("receita prevista por unidade altera só o previsto", () => {
    const row = monthlyEfficiency("2026-11", units, { ...data, financial_plans: [{ id: "f", organization_id: "a", month: "2026-11", revenue: 2000, costs: 200 }] }, "2026-11-23")[0];
    expect(row?.plannedProfit).toBe(1800); expect(row?.revenueDeviation).toBe(-1200); expect(row?.revenue).toBe(800); expect(row?.balance).toBe(700);
  });
});