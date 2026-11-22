import { describe, expect, it } from "vitest";
import { cashProjection } from "@/lib/cash-projection";

describe("caixa realizado versus previsto", () => {
  const inflows = [{ organization_id: "matriz", amount: 100, paid_at: "2025-12-01" }, { organization_id: "matriz", amount: 1000, paid_at: "2026-11-10" }, { organization_id: "filial", amount: 999, paid_at: "2026-11-10" }];
  const outflows = [{ organization_id: "matriz", amount: 200, paid_at: "2026-11-11" }];
  const obligation = { organization_id: "matriz", amount: 500, paid_amount: 100, status: "Parcial", due_date: "2026-10-10" };
  const rows = (receivables = [obligation], payables = [{ ...obligation, amount: 300, paid_amount: 200, due_date: "2026-12-10" }]) => cashProjection("2026", ["matriz"], inflows, outflows, receivables, payables, "2026-11-22");
  it("preserva saldos históricos recebidos, inclui ano anterior e não inventa histórico de previsão", () => {
    expect(rows()[9]).toMatchObject({ actual: 100, projected: null });
    expect(rows()[10]).toMatchObject({ actual: 900, projected: 1300 });
  });
  it("projeta só saldos em aberto por vencimento e leva atrasados ao mês atual", () => {
    expect(rows()[11]).toMatchObject({ actual: null, projected: 1200 });
  });
  it("exclui cancelados, quitados, sem prazo e outras unidades", () => {
    const receipts = [{ ...obligation, status: "Cancelado" }, { ...obligation, paid_amount: 500 }, { ...obligation, organization_id: "filial" }];
    const result = cashProjection("2026", ["matriz"], inflows, outflows, [...receipts, { ...obligation, due_date: null }], [], "2026-11-22");
    expect(result[10]?.projected).toBe(900);
  });
  it("recebimento substitui pendência sem somar duas vezes na previsão", () => {
    const result = cashProjection("2026", ["matriz"], [...inflows, { organization_id: "matriz", amount: 400, paid_at: "2026-11-22" }], outflows, [{ ...obligation, paid_amount: 500 }], [], "2026-11-22");
    expect(result[10]).toMatchObject({ actual: 1300, projected: 1300 });
  });
  it("pagamentos com data futura não são caixa recebido hoje", () => {
    const result = cashProjection("2026", ["matriz"], [...inflows, { organization_id: "matriz", amount: 700, paid_at: "2026-11-30" }], outflows, [], [], "2026-11-22");
    expect(result[10]?.actual).toBe(900);
  });
  it("despesa paga aumenta saídas e reduz saldo real sem descontar duas vezes na previsão", () => {
    const expense = { ...obligation, amount: 300, paid_amount: 200, due_date: "2026-11-22" };
    const before = cashProjection("2026", ["matriz"], inflows, outflows, [], [expense], "2026-11-22");
    const after = cashProjection("2026", ["matriz"], inflows, [...outflows, { organization_id: "matriz", amount: 100, paid_at: "2026-11-22" }], [], [{ ...expense, paid_amount: 300 }], "2026-11-22");
    expect(before[10]).toMatchObject({ actual: 900, projected: 800, outflow: 200 });
    expect(after[10]).toMatchObject({ actual: 800, projected: 800, outflow: 300 });
  });
});