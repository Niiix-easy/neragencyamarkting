import { describe, expect, it } from "vitest";
import { monthlyPerformance } from "@/lib/monthly-performance";

const inflows = [
  { organization_id: "matriz", paid_at: "2025-12-10", amount: 5000 },
  { organization_id: "matriz", paid_at: "2026-01-05", amount: 10000 },
  { organization_id: "matriz", paid_at: "2026-02-10", amount: 8000 },
  { organization_id: "filial", paid_at: "2026-01-08", amount: 3000 },
];
const outflows = [
  { organization_id: "matriz", paid_at: "2026-01-15", amount: 4000 },
  { organization_id: "matriz", paid_at: "2026-02-20", amount: 9000 },
  { organization_id: "filial", paid_at: "2026-01-12", amount: 1000 },
];

describe("monthlyPerformance", () => {
  it("calcula receita, custos, lucro e saldo acumulado por mês", () => {
    const rows = monthlyPerformance("2026", ["matriz", "filial"], inflows, outflows);
    const jan = rows.find((r) => r.month === "2026-01")!;
    expect(jan.revenue).toBe(13000);
    expect(jan.costs).toBe(5000);
    expect(jan.profit).toBe(8000);
    // saldo inicial 5000 (dez/2025) + 8000 = 13000
    expect(jan.balance).toBe(13000);
    const fev = rows.find((r) => r.month === "2026-02")!;
    expect(fev.revenue).toBe(8000);
    expect(fev.costs).toBe(9000);
    expect(fev.profit).toBe(-1000);
    expect(fev.balance).toBe(12000);
  });

  it("isola unidades e carrega o saldo inicial do ano anterior", () => {
    const rows = monthlyPerformance("2026", ["filial"], inflows, outflows);
    const jan = rows.find((r) => r.month === "2026-01")!;
    expect(jan.revenue).toBe(3000);
    expect(jan.costs).toBe(1000);
    expect(jan.profit).toBe(2000);
    // filial não tem saldo de 2025
    expect(jan.balance).toBe(2000);
  });
});
