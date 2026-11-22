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

import { buildCsv, inPeriod } from "@/lib/finance-export";
describe("exportação financeira", () => {
  it("period filter is inclusive and drops undated entries", () => {
    expect(inPeriod("2026-11-30", "2026-11-01", "2026-11-30")).toBe(true);
    expect(inPeriod("2026-12-01", "2026-11-01", "2026-11-30")).toBe(false);
    expect(inPeriod(null, "2026-11-01", "2026-11-30")).toBe(false);
  });
  it("CSV uses ; and comma decimals with org name", () => {
    const csv = buildCsv({ orgNames: { "org-1": "NER Matriz" }, from: "2026-11-01", to: "2026-11-30",
      receivables: [{ organization_id: "org-1", description: "Honorários", client_name: "TechFlow", due_date: "2026-11-10", amount: 12500, paid_amount: 12500, status: "Pago" }],
      payables: [], commissions: [] });
    expect(csv).toContain("NER Matriz;Honorários;TechFlow;2026-11-10;12500,00;12500,00;Pago");
    expect(csv).toContain("Resultado realizado;12500,00");
  });
});

import { chargeStatus, deadlineToDate, displayChargeStatus, planToTasks } from "@/lib/ops";

describe("cobranças", () => {
  it("payment covering the full amount marks the charge Pago", () => {
    expect(chargeStatus(1000, 1000)).toBe("Pago");
  });
  it("partial payment marks Parcial", () => {
    expect(chargeStatus(1000, 400)).toBe("Parcial");
  });
  it("open charge past its due date shows Vencido", () => {
    expect(displayChargeStatus("Pendente", "2026-11-01", "2026-11-22")).toBe("Vencido");
  });
  it("paid charge never shows Vencido", () => {
    expect(displayChargeStatus("Pago", "2026-11-01", "2026-11-22")).toBe("Pago");
  });
});

describe("plano aprovado vira tarefas", () => {
  it("converts '3 dias' into a due date 3 days later", () => {
    expect(deadlineToDate("3 dias", new Date("2026-11-22T12:00:00Z"))).toBe("2026-11-25");
  });
  it("creates one task per step linked to the lead", () => {
    const t = planToTasks([{ action: "Ligar para o CMO", owner: "Ana", deadline: "1 semana" }, { action: " ", owner: "", deadline: "" }], { id: "L1", organization_id: "O1" }, new Date("2026-11-22T12:00:00Z"));
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ lead_id: "L1", organization_id: "O1", responsible: "Ana", due_date: "2026-11-29" });
  });
});
