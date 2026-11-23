import { describe, it, expect } from "vitest";
import { moduleAllowed } from "@/lib/access";
import { costCategories } from "@/lib/cost-categories";
import { emptyUnitData } from "@/lib/unit-report";

describe("permissões por usuário", () => {
  it("bloqueio de clientes, lançamentos e metas prevalece para vendedores", () => {
    for (const module of ["clients", "finance", "goals"] as const) expect(moduleAllowed("Comercial", false, module, false, { [module]: "none" })).toBe(false);
  });
  it("consulta não concede escrita e edição permite ambas", () => {
    expect(moduleAllowed("Operação", false, "finance", false, { finance: "read" })).toBe(true);
    expect(moduleAllowed("Operação", false, "finance", true, { finance: "read" })).toBe(false);
    expect(moduleAllowed("Comercial", false, "goals", true, { goals: "write" })).toBe(true);
  });
  it("permissões internas nunca promovem clientes nem removem controle administrativo", () => {
    expect(moduleAllowed("Cliente", false, "finance", true, { finance: "write" })).toBe(false);
    expect(moduleAllowed("Administrador", false, "finance", true, { finance: "none" })).toBe(true);
    expect(moduleAllowed(null, false, "clients", false)).toBe(false);
  });
});
describe("categorias de custo", () => {
  const payment = { id: "p", organization_id: "a", receivable_id: "r", amount: 1000, paid_at: "2026-11-01", created_at: "", method: null, reference: null };
  const payable = { id: "c", organization_id: "a", supplier: "S", description: null, category: "Software", amount: 800, paid_amount: 200, due_date: "2026-12-01", status: "Parcial", paid_at: null, created_at: "", client_id: null };
  const outflow = { ...payment, payable_id: "c", amount: 200 };
  it("custos usam data e valor pago, não o vencimento nem o valor da obrigação", () => {
    const result = costCategories("2026-11", ["a"], { ...emptyUnitData, payments: [payment], payables: [payable], payable_payments: [outflow] }, "2026-11-23");
    expect(result.paid).toBe(200); expect(result.profit).toBe(800); expect(result.rows[0]?.allocatedProfit).toBe(800);
  });
  it("planejamento agrupa por vencimento e exclui canceladas e outras unidades", () => {
    const e = { id: "e", organization_id: "a", description: "S", category: "Software", amount: 300, due_date: "2026-11-25", status: "Planejado", created_at: "" };
    const result = costCategories("2026-11", ["a"], { ...emptyUnitData, expense_plans: [e, { ...e, status: "Cancelado", amount: 999 }, { ...e, organization_id: "b", amount: 999 }], financial_plans: [{ id: "f", organization_id: "a", month: "2026-11", revenue: 1000, costs: 100 }] });
    expect(result.planned).toBe(400); expect(result.plannedProfit).toBe(600); expect(result.rows.find(r => r.category === "Software")?.allocatedPlannedProfit).toBe(450); expect(result.paid).toBe(0);
  });
  it("o rateio conserva o lucro total e não divide por zero", () => {
    const data = { ...emptyUnitData, payments: [payment], payables: [payable, { ...payable, id: "d", category: "Pessoal" }], payable_payments: [outflow, { ...outflow, id: "q", payable_id: "d", amount: 300 }] };
    const result = costCategories("2026-11", ["a"], data);
    expect(result.rows.reduce((s, r) => s + (r.allocatedProfit ?? 0), 0)).toBe(500);
    expect(costCategories("2026-11", ["a"], emptyUnitData).rows).toEqual([]);
  });
});