import { describe, expect, it } from "vitest";
import { expenseAlerts } from "@/lib/alerts";
import { projectDelivery } from "@/lib/project-delivery";
import { cashFlow, monthlyPnl } from "@/lib/unit-report";

describe("despesas e entregas por unidade", () => {
  it("avisa sete dias antes, no vencimento e no atraso, sem despesas pagas ou de outra unidade", () => {
    const row = { organization_id: "matriz", due_date: "2026-11-29", amount: 900, paid_amount: 0 };
    const alerts = expenseAlerts([row, { ...row, due_date: "2026-11-30" }, { ...row, due_date: "2026-11-22" }, { ...row, due_date: "2026-11-21" }, { ...row, paid_amount: 900 }, { ...row, organization_id: "filial" }], "matriz", "2026-11-22");
    expect(alerts.map(a => [a.daysLeft, a.level])).toEqual([[-1, "Vencida"], [0, "Vence hoje"], [7, "Vence em breve"]]);
  });
  it("separa entregas concluídas das pendências e ignora canceladas e outras unidades", () => {
    const row = { organization_id: "matriz", project_id: "p1", status: "Concluído" };
    const r = projectDelivery({ id: "p1", organization_id: "matriz" }, [row, { ...row, status: "Aprovado" }, { ...row, status: "Cancelado" }, { ...row, organization_id: "filial" }]);
    expect(r.delivered).toEqual([row]);
    expect(r.pending).toHaveLength(1);
    expect(r.percent).toBe(50);
  });
  it("pagamento de 900 reduz P&L e caixa em 900 no mês pago e carrega saldo anterior", () => {
    const units = [{ id: "matriz", name: "Matriz" }];
    const income = [{ organization_id: "matriz", amount: 1000, paid_at: "2025-12-01" }, { organization_id: "matriz", amount: 2500, paid_at: "2026-11-01" }];
    const expense = [{ organization_id: "matriz", amount: 900, paid_at: "2026-11-22" }];
    expect(monthlyPnl("2026", units, income, expense).find(r => r.month === "2026-11")?.result).toBe(1600);
    const flow = cashFlow("2026", ["matriz"], income, expense);
    expect(flow.find(r => r.month === "2026-11")).toMatchObject({ opening: 1000, closing: 2600, outflow: 900 });
    expect(flow.find(r => r.month === "2026-12")?.opening).toBe(2600);
    expect(cashFlow("2026", ["filial"], income, expense).at(-1)?.closing).toBe(0);
  });
});