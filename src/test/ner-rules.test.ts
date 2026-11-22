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

import { isColdLead, projectBalance } from "@/lib/ops";

describe("saldo do projeto", () => {
  it("balance is budget minus hours × rate, progress from done tasks", () => {
    const b = projectBalance(
      { id: "P1", budget: 10000, status: "Em andamento", due_date: "2026-12-31" },
      [{ project_id: "P1", status: "Concluída", due_date: null }, { project_id: "P1", status: "A fazer", due_date: "2026-11-01" }, { project_id: "P2", status: "A fazer", due_date: null }],
      [{ project_id: "P1", hours: 10, hourly_rate: 150 }, { project_id: "P2", hours: 99, hourly_rate: 1 }],
      "2026-11-22",
    );
    expect(b.balance).toBe(8500);
    expect(b.progress).toBe(50);
    expect(b.lateTasks).toBe(1);
  });
});

describe("leads frios", () => {
  const base = { status: "Em contato", ai_score: null, qualification: null, ai_assessment: null, created_at: "2026-11-20T00:00:00Z" };
  it("score below 40 is cold", () => expect(isColdLead({ ...base, ai_score: 35 }, "2026-11-22")).toBe(true));
  it("new lead untouched over 30 days is cold", () => expect(isColdLead({ ...base, status: "Novo", created_at: "2026-10-01T00:00:00Z" }, "2026-11-22")).toBe(true));
  it("converted lead is never cold", () => expect(isColdLead({ ...base, status: "Convertido", ai_score: 10 }, "2026-11-22")).toBe(false));
});

import { monthKpis, pct } from "@/lib/ops";

describe("contas a pagar parciais", () => {
  it("partial payable counts paid part as Pago and the rest as A pagar", () => {
    const s = financeSummary([], [{ amount: 1000, paid_amount: 300, status: "Parcial", due_date: null }], [], "2026-11-22");
    expect(s.paid).toBe(300);
    expect(s.toPay).toBe(700);
  });
});

describe("metas", () => {
  it("revenue progress uses the requested R$ 1000 target and caps at 100%", () => {
    expect(pct(monthKpis("2026-11", [{ amount: 500, paid_at: "2026-11-03" }], [], []).revenue, 1000)).toBe(50);
    expect(pct(monthKpis("2026-11", [{ amount: 1200, paid_at: "2026-11-03" }], [], []).revenue, 1000)).toBe(100);
  });
  it("changing the month changes revenue progress against that month's target", () => {
    const payments = [{ amount: 9500, paid_at: "2026-10-14" }, { amount: 17500, paid_at: "2026-11-19" }];
    expect(pct(monthKpis("2026-10", payments, [], []).revenue, 30000)).toBe(32);
    expect(pct(monthKpis("2026-11", payments, [], []).revenue, 40000)).toBe(44);
  });
  it("completed task KPI counts only completion dates in the selected month", () => {
    const tasks = [{ completed_at: "2026-10-31T12:00:00Z" }, { completed_at: "2026-11-22T12:00:00Z" }, { completed_at: "2026-11-23T12:00:00Z" }, { completed_at: null }];
    expect(monthKpis("2026-10", [], [], tasks).tasksDone).toBe(1);
    expect(monthKpis("2026-11", [], [], tasks).tasksDone).toBe(2);
  });
  it("revenue counts only payments received in the month", () => {
    const k = monthKpis("2026-11", [{ amount: 500, paid_at: "2026-11-03" }, { amount: 900, paid_at: "2026-10-30" }], [], []);
    expect(k.revenue).toBe(500);
  });
  it("hot lead is Quente or score >= 70, never Perdido", () => {
    const L = (o: object) => ({ status: "Em contato", ai_score: null, qualification: null, ai_assessment: null, ...o });
    const k = monthKpis("2026-11", [], [L({ ai_score: 75 }), L({ ai_score: 90, status: "Perdido" }), L({ qualification: { classification: "Quente" } }), L({ ai_score: 50 })], []);
    expect(k.hotLeads).toBe(2);
  });
});
