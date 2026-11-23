import { describe, expect, it } from "vitest";
import { emptyUnitData } from "@/lib/unit-report";
import { expensePlanTotal, financialDeviation, planAmount, plannedPerformance } from "@/lib/financial-planning";

describe("planejamento financeiro", () => {
  const expense = { id: "e", organization_id: "a", description: "Software", category: "Software", amount: 200, due_date: "2026-11-25", status: "Planejado", created_at: "" };
  it("soma despesas por unidade e mês de vencimento, excluindo canceladas", () => {
    expect(expensePlanTotal("a", "2026-11", [expense, { ...expense, id: "b", organization_id: "b", amount: 900 }, { ...expense, id: "c", status: "Cancelado", amount: 700 }, { ...expense, id: "d", due_date: "2026-12-01", amount: 500 }])).toBe(200);
  });
  it("despesas detalhadas alteram o previsto sem alterar custos pagos, lucro ou saldo real", () => {
    const data = { ...emptyUnitData, expense_plans: [expense], financial_plans: [{ id: "p", organization_id: "a", month: "2026-11", revenue: 1000, costs: 300 }] };
    const row = plannedPerformance("2026", [{ id: "a", name: "Matriz" }], data, "2026-11-23").find(r => r.month === "2026-11");
    expect(row?.plannedCosts).toBe(500);
    expect(row?.plannedProfit).toBe(500);
    expect(row?.plannedBalance).toBe(500);
    expect(row?.costs).toBe(0);
    expect(row?.profit).toBe(0);
    expect(row?.balance).toBe(0);
  });
  it("não inventa receita nem lucro quando só há despesas previstas sem plano mensal", () => {
    const row = plannedPerformance("2026", [{ id: "a", name: "Matriz" }], { ...emptyUnitData, expense_plans: [expense] }, "2026-11-23").find(r => r.month === "2026-11");
    expect(row?.plannedCosts).toBe(200);
    expect(row?.plannedRevenue).toBeNull();
    expect(row?.plannedProfit).toBeNull();
    expect(row?.plannedBalance).toBeNull();
  });
  it("alerta a partir de 20% em ambas as direções, inclusive previsão negativa ou zero", () => {
    expect(financialDeviation(80, 100)?.alert).toBe(true);
    expect(financialDeviation(120, 100)?.alert).toBe(true);
    expect(financialDeviation(81, 100)?.alert).toBe(false);
    expect(financialDeviation(-120, -100)?.alert).toBe(true);
    expect(financialDeviation(1, 0)?.alert).toBe(true);
    expect(financialDeviation(0, 0)?.alert).toBe(false);
    expect(financialDeviation(100, null)).toBeNull();
  });
  it("isola unidades, exclui pagamentos futuros e compara o mês corrente proporcionalmente", () => {
    const data = { ...emptyUnitData, payments: [{ id: "1", organization_id: "a", amount: 1000, paid_at: "2026-10-01", receivable_id: "r", created_at: "", method: null, reference: null }, { id: "2", organization_id: "a", amount: 400, paid_at: "2026-11-01", receivable_id: "r", created_at: "", method: null, reference: null }, { id: "3", organization_id: "a", amount: 9999, paid_at: "2026-11-30", receivable_id: "r", created_at: "", method: null, reference: null }], financial_plans: [{ id: "p", organization_id: "a", month: "2026-11", revenue: 1200, costs: 600 }] };
    const rows = plannedPerformance("2026", [{ id: "a", name: "Matriz" }, { id: "b", name: "Filial" }], data, "2026-11-15");
    const a = rows.find(r => r.unitId === "a" && r.month === "2026-11");
    expect(a?.revenue).toBe(400);
    expect(a?.balance).toBe(1400);
    expect(a?.plannedProfit).toBe(600);
    expect(a?.plannedBalance).toBe(1600);
    expect(a?.expectedProfit).toBe(300);
    expect(a?.expectedBalance).toBe(1300);
    expect(rows.find(r => r.unitId === "b" && r.month === "2026-11")?.plannedProfit).toBeNull();
    expect(rows.find(r => r.month === "2026-12")?.future).toBe(true);
  });
  it("aceita zero explícito e rejeita valores ausentes, negativos ou fracionários além de centavos", () => {
    expect(planAmount("0")).toBe(0);
    expect(planAmount("1234.56")).toBe(1234.56);
    for (const value of ["", "-1", "NaN", "Infinity", "1.001"]) expect(() => planAmount(value)).toThrow();
  });
  it("carrega o caixa previsto nos meses futuros sem inventar planos ausentes", () => {
    const data = { ...emptyUnitData, financial_plans: [
      { id: "n", organization_id: "a", month: "2026-11", revenue: 1000, costs: 300 },
      { id: "d", organization_id: "a", month: "2026-12", revenue: 800, costs: 200 },
    ] };
    const rows = plannedPerformance("2026", [{ id: "a", name: "Matriz" }], data, "2026-11-15");
    expect(rows.find(r => r.month === "2026-11")?.plannedBalance).toBe(700);
    expect(rows.find(r => r.month === "2026-12")?.plannedBalance).toBe(1300);
    const missing = plannedPerformance("2026", [{ id: "a", name: "Matriz" }], { ...data, financial_plans: data.financial_plans.filter(p => p.month !== "2026-11") }, "2026-11-15");
    expect(missing.find(r => r.month === "2026-12")?.plannedBalance).toBeNull();
  });
});