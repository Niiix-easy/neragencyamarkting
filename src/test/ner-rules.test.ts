import { describe, expect, it } from "vitest";
import { financeSummary } from "@/lib/finance";
import { moveStage } from "@/lib/pipeline";
import { roleCan } from "@/lib/org";

describe("pipeline", () => {
  it("advances Proposta enviada to Negociação at 80%", () => {
    expect(moveStage("Proposta enviada", 1)).toEqual({ stage: "Negociação", probability: 80 });
  });
  it("cannot advance past Ganho", () => {
    expect(moveStage("Ganho", 1)).toBeNull();
  });
});

describe("financeiro", () => {
  it("result is received minus paid payables", () => {
    const s = financeSummary(
      [{ amount: 12500, paid_amount: 12500, status: "Pago", due_date: "2026-11-10" }, { amount: 18000, paid_amount: 0, status: "Pendente", due_date: "2026-11-01" }],
      [{ amount: 1450, status: "Pago", due_date: null }, { amount: 4200, status: "Pendente", due_date: null }],
      [],
      "2026-11-22",
    );
    expect(s.result).toBe(11050);
    expect(s.toReceive).toBe(18000);
    expect(s.overdue).toBe(18000);
    expect(s.toPay).toBe(4200);
  });
});

describe("perfis", () => {
  it("Comercial sees finance but cannot edit it", () => {
    expect(roleCan("Comercial", false, "finance")).toBe(true);
    expect(roleCan("Comercial", false, "finance.write")).toBe(false);
  });
  it("Cliente has no CRM access", () => {
    expect(roleCan("Cliente", false, "crm")).toBe(false);
  });
});
