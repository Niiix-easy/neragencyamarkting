import { describe, expect, it } from "vitest";
import { emptyUnitData, monthlyRevenue, unitReport } from "@/lib/unit-report";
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