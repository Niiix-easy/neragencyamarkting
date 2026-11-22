import { describe, expect, it } from "vitest";
import { cashFlow } from "@/lib/unit-report";
describe("cashFlow", () => {
  const ins = [{ organization_id: "a", paid_at: "2025-12-10", amount: 100 }, { organization_id: "a", paid_at: "2026-02-05", amount: 500 }, { organization_id: "b", paid_at: "2026-02-05", amount: 999 }];
  const outs = [{ organization_id: "a", paid_at: "2026-02-20", amount: "200" }];
  it("carrega saldo anterior e acumula por mês", () => {
    const r = cashFlow("2026", ["a"], ins, outs);
    expect(r[0]).toMatchObject({ opening: 100, closing: 100 });
    expect(r[1]).toMatchObject({ inflow: 500, outflow: 200, net: 300, closing: 400 });
    expect(r[11]?.closing).toBe(400);
  });
  it("isola unidades", () => { expect(cashFlow("2026", ["b"], ins, outs)[1]?.closing).toBe(999); });
});
