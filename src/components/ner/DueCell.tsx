import { dateBR } from "@/lib/format";
import { isLate } from "@/lib/ops";

export function DueCell({ status, due }: { status: string; due: string | null }) {
  if (!due) return <span className="text-muted-foreground">—</span>;
  const late = isLate(status, due);
  return <span className={late ? "font-medium text-destructive" : ""}>{dateBR(due)}{late && " · atrasado"}</span>;
}
