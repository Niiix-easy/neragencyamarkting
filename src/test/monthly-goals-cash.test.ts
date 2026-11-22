import { describe, expect, it } from "vitest";
import { goalValue, projectGoalKpis, projectGoalAlerts } from "@/lib/monthly-project-goals";
import { openExpenses } from "@/lib/cash-obligations";
import { cashFlow, emptyUnitData, monthlyPnl } from "@/lib/unit-report";

describe("metas e despesas", () => {
  it("metas anuais confirmadas de R$ 1.000 em cada unidade ficam independentes em todos os 12 meses", () => {
    const units = [{ id: "matriz", name: "Matriz" }, { id: "filial", name: "Filial" }];
    const goals = units.flatMap(u => Array.from({ length: 12 }, (_, i) => ({ organization_id: u.id, month: `2026-${String(i + 1).padStart(2, "0")}`, revenue_target: 1000 })));
    const payments = goals.map((g, i) => ({ organization_id: g.organization_id, paid_at: `${g.month}-20`, amount: 100 + i }));
    const report = monthlyPnl("2026", units, payments, [], goals);
    expect(report).toHaveLength(12);
    for (const [i, row] of report.entries()) {
      expect(row.comparisons[0]).toMatchObject({ id: "matriz", target: 1000, deviation: 100 + i - 1000 });
      expect(row.comparisons[1]).toMatchObject({ id: "filial", target: 1000, deviation: 112 + i - 1000 });
    }
  });
  it("meta confirmada de R$ 1.000 em novembro é independente por unidade e só altera o desvio", () => {
    const units = [{ id: "matriz", name: "Matriz" }, { id: "filial", name: "Filial" }];
    const goals = units.map(u => ({ organization_id: u.id, month: "2026-11", revenue_target: 1000 }));
    const income = [{ organization_id: "matriz", paid_at: "2026-11-22", amount: 800 }, { organization_id: "filial", paid_at: "2026-11-22", amount: 1200 }];
    const nov = monthlyPnl("2026", units, income, [], goals).find(r => r.month === "2026-11");
    expect(nov?.comparisons).toEqual([expect.objectContaining({ id: "matriz", target: 1000, deviation: -200, result: 800 }), expect.objectContaining({ id: "filial", target: 1000, deviation: 200, result: 1200 })]);
    expect(monthlyPnl("2026", units, income, [], goals).find(r => r.month === "2026-10")?.comparisons[0]?.target).toBeNull();
  });
  it("metas monetárias aceitam zero e centavos; quantidades são inteiras não negativas", () => {
    expect(goalValue("1000,50")).toBe(1000.5);
    expect(goalValue("0", true)).toBe(0);
    for (const v of ["", "-1", "NaN", "1.234"]) expect(() => goalValue(v)).toThrow();
    expect(() => goalValue("1.5", true)).toThrow();
  });
  it("metas de projeto contam tarefas por conclusão e entregas concluídas por mês do prazo, só do projeto e unidade", () => {
    const p = { id: "p1", organization_id: "matriz" };
    const t = { project_id: "p1", organization_id: "matriz", completed_at: "2026-11-22" };
    const d = { project_id: "p1", organization_id: "matriz", due_date: "2026-11-25", status: "Concluído" };
    expect(projectGoalKpis(p, "2026-11", [t, { ...t, organization_id: "filial" }, { ...t, completed_at: "2026-10-01" }], [d, { ...d, status: "Aprovado" }, { ...d, project_id: "p2" }, { ...d, due_date: "2026-12-01" }])).toEqual({ tasksDone: 1, delivered: 1 });
    expect(projectGoalAlerts("2026-11", [], emptyUnitData)).toEqual([]);
  });
  it("despesas em aberto excluem pagas e canceladas, descontam pagamentos parciais e isolam unidade", () => {
    const p = { organization_id: "matriz", amount: 900, paid_amount: 200, status: "Parcial" };
    expect(openExpenses("matriz", [p, { ...p, paid_amount: 900 }, { ...p, status: "Cancelado" }, { ...p, organization_id: "filial" }])).toBe(700);
  });
  it("alertas de projeto começam em 80%, atingem em 100% e não vazam outras unidades ou meses", () => {
    const project = { id: "p1", name: "Campanha", organization_id: "matriz" };
    const goal = { id: "g1", project_id: "p1", organization_id: "matriz", month: "2026-11", tasks_done_target: 5, deliverables_target: 1 };
    const tasks = Array.from({ length: 4 }, () => ({ project_id: "p1", organization_id: "matriz", completed_at: "2026-11-22" }));
    const data = { project_goals: [goal], projects: [project], tasks, deliverables: [{ project_id: "p1", organization_id: "matriz", due_date: "2026-11-28", status: "Concluído" }] };
    expect(projectGoalAlerts("2026-11", [{ id: "matriz", name: "Matriz" }], data)).toEqual([expect.objectContaining({ metric: "Tarefas", percent: 80, level: "proxima" }), expect.objectContaining({ metric: "Entregas", percent: 100, level: "atingida" })]);
    expect(projectGoalAlerts("2026-10", [{ id: "matriz", name: "Matriz" }], data)).toEqual([]);
    expect(projectGoalAlerts("2026-11", [{ id: "filial", name: "Filial" }], data)).toEqual([]);
  });
  it("metas alteram apenas desvio do P&L e caixa desconta só despesas pagas", () => {
    const units = [{ id: "matriz", name: "Matriz" }];
    const income = [{ organization_id: "matriz", amount: 1000, paid_at: "2026-11-22" }];
    const paid = [{ organization_id: "matriz", amount: 200, paid_at: "2026-11-22" }];
    const goal = [{ organization_id: "matriz", month: "2026-11", revenue_target: 1250 }];
    expect(monthlyPnl("2026", units, income, paid, goal).find(r => r.month === "2026-11")?.comparisons[0]).toMatchObject({ result: 800, target: 1250, deviation: -250 });
    expect(cashFlow("2026", ["matriz"], income, paid).find(r => r.month === "2026-11")).toMatchObject({ outflow: 200, closing: 800 });
  });
});