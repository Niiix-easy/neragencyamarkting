export type ImportedEntry = { kind: "receita" | "custo"; description: string; party: string; amount: number; due: string; paid: string | null; category: string; method: string };
export type ImportResult = { entries: ImportedEntry[]; errors: string[] };

const norm = (v: unknown) => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
const COLS: Record<keyof ImportedEntry, string[]> = {
  kind: ["tipo"], description: ["descricao", "historico"], party: ["cliente", "fornecedor", "cliente / fornecedor", "cliente/fornecedor", "contato"],
  amount: ["valor", "valor (r$)"], due: ["vencimento", "data de vencimento"], paid: ["pagamento", "data do pagamento", "data de pagamento", "pago em", "recebido em"],
  category: ["categoria"], method: ["forma", "forma de pagamento", "metodo"],
};

export function parseCsv(text: string): string[][] {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter(l => l.trim());
  const sep = (lines[0]?.split(";").length ?? 0) >= (lines[0]?.split(",").length ?? 0) ? ";" : ",";
  return lines.map(line => {
    const out: string[] = []; let cur = ""; let q = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
      else if (c === sep && !q) { out.push(cur); cur = ""; }
      else cur += c;
    }
    out.push(cur);
    return out.map(s => s.trim());
  });
}

export function parseMoney(v: unknown): number {
  if (typeof v === "number") return Math.round(v * 100) / 100;
  let s = String(v ?? "").replace(/r\$|\s/gi, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(Math.abs(n) * 100) / 100 : NaN;
}

export function parseDate(v: unknown): string | null {
  if (v instanceof Date && !isNaN(v.getTime())) return v.toISOString().slice(0, 10);
  const s = String(v ?? "").trim();
  if (!s) return null;
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}`;
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

export function parseEntryRows(rows: unknown[][]): ImportResult {
  const header = (rows[0] ?? []).map(norm);
  const idx = Object.fromEntries(Object.entries(COLS).map(([k, names]) => [k, header.findIndex(h => names.includes(h))])) as Record<keyof ImportedEntry, number>;
  const missing = (["kind", "description", "amount", "due"] as const).filter(k => idx[k] < 0);
  if (missing.length) return { entries: [], errors: [`Colunas obrigatórias ausentes: ${missing.map(k => ({ kind: "Tipo", description: "Descrição", amount: "Valor", due: "Vencimento" })[k]).join(", ")}.`] };
  const entries: ImportedEntry[] = []; const errors: string[] = [];
  rows.slice(1).forEach((r, i) => {
    const line = i + 2;
    if (r.every(c => String(c ?? "").trim() === "")) return undefined;
    const cell = (k: keyof ImportedEntry) => (idx[k] >= 0 ? r[idx[k]] : undefined);
    const t = norm(cell("kind"));
    const kind = t.startsWith("rec") || t === "entrada" ? "receita" : t.startsWith("cust") || t.startsWith("desp") || t === "saida" ? "custo" : null;
    const amount = parseMoney(cell("amount")); const due = parseDate(cell("due"));
    const description = String(cell("description") ?? "").trim(); const party = String(cell("party") ?? "").trim();
    const paidRaw = cell("paid"); const paid = parseDate(paidRaw);
    if (!kind) return errors.push(`Linha ${line}: tipo deve ser Receita ou Custo.`);
    if (!description) return errors.push(`Linha ${line}: descrição vazia.`);
    if (!(amount > 0)) return errors.push(`Linha ${line}: valor inválido.`);
    if (!due) return errors.push(`Linha ${line}: vencimento inválido (use dd/mm/aaaa).`);
    if (String(paidRaw ?? "").trim() && !paid) return errors.push(`Linha ${line}: data de pagamento inválida.`);
    if (kind === "custo" && !party) return errors.push(`Linha ${line}: custo precisa de fornecedor.`);
    return void entries.push({ kind, description, party, amount, due, paid, category: String(cell("category") ?? "").trim() || "Outros", method: String(cell("method") ?? "").trim() || "PIX / Transferência" });
  });
  return { entries, errors };
}
