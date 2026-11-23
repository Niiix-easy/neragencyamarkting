import { expect, it } from "vitest";
import { csvCell, buildCsv } from "@/lib/finance-export";
it("neutraliza fórmulas em texto exportado, inclusive espaços e controles iniciais", () => {
  for (const value of ["=1+1", "+SUM(A1)", "-cmd", "@SUM(A1)", "  =1", "\t=1", "\r=1"]) expect(csvCell(value).replace(/^"/, "").startsWith("'")).toBe(true);
});
it("mantém valores monetários negativos numéricos e aspas brasileiras válidas", () => {
  expect(csvCell("-123,45")).toBe("-123,45");
  expect(csvCell('Nome;"Empresa"')).toBe('"Nome;""Empresa"""');
});
it("a exportação neutraliza fórmulas nos nomes e descrições sem modificar dados salvos", () => {
  const data = { orgNames: { a: "=1+1" }, from: "", to: "", receivables: [{ organization_id: "a", description: "@SUM(A1)", client_name: "+cmd", due_date: null, amount: 100, paid_amount: 100, status: "Pago" }], payables: [], commissions: [] };
  expect(buildCsv(data)).toContain("'=1+1;'@SUM(A1);'+cmd;");
  expect(data.receivables[0]?.description).toBe("@SUM(A1)");
});