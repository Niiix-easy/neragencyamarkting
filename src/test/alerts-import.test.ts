import { describe, it, expect } from "vitest";
import { goalAlerts } from "@/lib/alerts";
import { parseEntryRows, parseCsv, parseMoney } from "@/lib/entry-import";

describe("alertas de meta", () => {
  const goal = { revenue_target: 1000, tasks_done_target: 10 };
  it("avisa ao chegar a 80% da meta", () => {
    expect(goalAlerts("Matriz", { revenue: 800, tasksDone: 2 }, goal)).toEqual([expect.objectContaining({ metric: "Receita", level: "proxima", percent: 80 })]);
  });
  it("não avisa abaixo de 80%", () => { expect(goalAlerts("Matriz", { revenue: 790, tasksDone: 7 }, goal)).toEqual([]); });
  it("marca meta atingida em 100%", () => { expect(goalAlerts("Filial", { revenue: 0, tasksDone: 10 }, goal)[0]?.level).toBe("atingida"); });
});

describe("importação de planilha", () => {
  it("lê valores e datas no formato brasileiro", () => {
    const r = parseEntryRows(parseCsv("Tipo;Descrição;Cliente/Fornecedor;Valor;Vencimento;Pagamento\nReceita;Site;Bella;\"R$ 1.234,56\";05/11/2026;10/11/2026\nCusto;Hospedagem;AWS;200;2026-11-20;"));
    expect(r.errors).toEqual([]);
    expect(r.entries[0]).toMatchObject({ kind: "receita", amount: 1234.56, due: "2026-11-05", paid: "2026-11-10" });
    expect(r.entries[1]).toMatchObject({ kind: "custo", amount: 200, paid: null });
  });
  it("rejeita custo sem fornecedor e valor inválido", () => {
    const r = parseEntryRows([["Tipo", "Descrição", "Fornecedor", "Valor", "Vencimento"], ["Custo", "X", "", "10", "01/11/2026"], ["Receita", "Y", "", "abc", "01/11/2026"]]);
    expect(r.entries).toHaveLength(0);
    expect(r.errors).toHaveLength(2);
  });
  it("converte número da planilha", () => { expect(parseMoney(99.999)).toBe(100); });
});
