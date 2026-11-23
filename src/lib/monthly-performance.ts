type Cash = { organization_id: string; paid_at: string; amount: number | string };

export type MonthlyPerformanceRow = {
  month: string;
  label: string;
  revenue: number;
  costs: number;
  profit: number;
  balance: number;
};

/** Desempenho mensal em regime de caixa: receita (payments), custos (payable_payments), lucro e saldo acumulado desde o início. */
export function monthlyPerformance(year: string, unitIds: string[], inflows: Cash[], outflows: Cash[]): MonthlyPerformanceRow[] {
  const ids = new Set(unitIds);
  const sum = (rows: Cash[], test: (m: string) => boolean) =>
    rows.filter((r) => ids.has(r.organization_id) && test(r.paid_at.slice(0, 7))).reduce((s, r) => s + Number(r.amount), 0);
  let balance = sum(inflows, (m) => m < `${year}-01`) - sum(outflows, (m) => m < `${year}-01`);
  return Array.from({ length: 12 }, (_, i) => {
    const month = `${year}-${String(i + 1).padStart(2, "0")}`;
    const revenue = sum(inflows, (m) => m === month);
    const costs = sum(outflows, (m) => m === month);
    const profit = revenue - costs;
    balance += profit;
    return {
      month,
      label: new Date(`${month}-01T12:00:00Z`).toLocaleDateString("pt-BR", { month: "short", timeZone: "UTC" }),
      revenue,
      costs,
      profit,
      balance,
    };
  });
}
