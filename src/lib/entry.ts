export function entryAmount(value: string): number {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0 || Math.abs(amount * 100 - Math.round(amount * 100)) > 0.000001) throw new Error("Informe um valor positivo com até duas casas decimais.");
  return amount;
}