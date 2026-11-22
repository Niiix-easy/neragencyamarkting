import { describe, expect, it } from "vitest";
import { emptyUnitData, monthlyPnl, monthlyRevenue, unitReport } from "@/lib/unit-report";
import { roleCan } from "@/lib/org";

describe("receita mensal por unidade", () => {
  const units = [{ id: "org-1", name: "Matriz" }, { id: "org-2", name: "Filial SP" }];
  const payments = [
    { organization_id: "org-1", amount: 1000, paid_at: "2026-11-01" },
    { organization_id: "org-2", amount: 500, paid_at: "2026-11-30" },
    { organization_id: "org-1", amount: 700, paid_at: "2026-10-15" },
    { organization_id: "org-1", amount: 900, paid_at: "2025-11-15" },
  ];
  it("groups payments by receipt month and unit, not other years", () => {
    const rows = monthlyRevenue("2026", units, payments);
    expect(rows.find(r => r.month === "2026-11")).toMatchObject({ total: 1500, values: { "org-1": 1000, "org-2": 500 } });
    expect(rows.find(r => r.month === "2026-10")?.total).toBe(700);
    expect(rows.find(r => r.month === "2026-01")?.total).toBe(0);
  });
  it("unit filter excludes the other unit from consolidated revenue", () => {
    expect(monthlyRevenue("2026", units.filter(u => u.id === "org-2"), payments).find(r => r.month === "2026-11")?.total).toBe(500);
  });
  it("monthly P&L subtracts paid expenses in their payment month and preserves unit isolation", () => {
    const expenses = [
      { organization_id: "org-1", amount: 300, paid_at: "2026-11-02" },
      { organization_id: "org-1", amount: 200, paid_at: "2026-10-31" },
      { organization_id: "org-2", amount: 600, paid_at: "2026-11-10" },
      { organization_id: "org-1", amount: 9000, paid_at: "2025-11-10" },
    ];
    const rows = monthlyPnl("2026", units, payments, expenses);
    const november = rows.find(r => r.month === "2026-11");
    expect(november).toMatchObject({ total: 1500, paid: 900, result: 600 });
    expect(november?.comparisons.find(c => c.id === "org-1")).toMatchObject({ revenue: 1000, paid: 300, result: 700 });
    expect(november?.comparisons.find(c => c.id === "org-2")).toMatchObject({ revenue: 500, paid: 600, result: -100 });
    expect(rows.find(r => r.month === "2026-10")?.result).toBe(500);
    expect(monthlyPnl("2026", units.filter(u => u.id === "org-2"), payments, expenses).find(r => r.month === "2026-11")).toMatchObject({ total: 500, paid: 600, result: -100 });
  });
  it("compares each unit with its own monthly target using signed deviations", () => {
    const goals = [{organization_id:"org-1", month:"2026-11", revenue_target:2000}, {organization_id:"org-2", month:"2026-11", revenue_target:400}];
    const row = monthlyRevenue("2026", units, payments, goals).find(r => r.month === "2026-11");
    expect(row?.comparisons.find(c => c.id === "org-1")).toMatchObject({revenue:1000,target:2000,deviation:-1000,deviationPct:-50});
    expect(row?.comparisons.find(c => c.id === "org-2")).toMatchObject({revenue:500,target:400,deviation:100,deviationPct:25});
  });
  it("missing and zero targets never produce fabricated or infinite percentages", () => {
    const row = monthlyRevenue("2026", units, payments, [{organization_id:"org-1",month:"2026-11",revenue_target:0}]).find(r => r.month === "2026-11");
    expect(row?.comparisons.find(c => c.id === "org-1")).toMatchObject({target:0,deviation:1000,deviationPct:null});
    expect(row?.comparisons.find(c => c.id === "org-2")).toMatchObject({target:null,deviation:null,deviationPct:null});
  });
  it("client role has no staff revenue or manager access", () => {
    expect(roleCan("Cliente", false, "finance")).toBe(false);
    expect(roleCan("Cliente", false, "approve")).toBe(false);
  });
  it("empty unit report never invents results", () => {
    const report = unitReport("org-1", "2026-11", emptyUnitData);
    expect(report.finance.result).toBe(0);
    expect(report.kpis.revenue).toBe(0);
    expect(report.projects).toHaveLength(0);
  });
});