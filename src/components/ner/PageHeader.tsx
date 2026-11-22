import type { ReactNode } from "react";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string | undefined; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, hint, tone = "primary" }: { label: string; value: string; hint?: string; tone?: "primary" | "success" | "warning" | "destructive" }) {
  const toneCls = { primary: "text-primary", success: "text-success", warning: "text-warning", destructive: "text-destructive" }[tone];
  return (
    <div className="rounded-xl border bg-card p-5">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={`mt-2 font-mono text-2xl font-semibold ${toneCls}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

const TONES: Record<string, string> = {
  success: "bg-success/15 text-success border-success/30",
  warning: "bg-warning/15 text-warning border-warning/30",
  destructive: "bg-destructive/15 text-destructive border-destructive/30",
  primary: "bg-primary/15 text-primary border-primary/30",
  muted: "bg-muted text-muted-foreground border-border",
};
const STATUS_TONE: Record<string, keyof typeof TONES> = {
  Ativo: "success", Pago: "success", Aceita: "success", Ganho: "success", Excelente: "success", Disponível: "success", Qualificado: "primary",
  Pendente: "warning", Enviada: "primary", Negociação: "warning", Atenção: "warning", Bom: "primary", Novo: "muted", Rascunho: "muted",
  Atrasado: "destructive", Cancelado: "destructive", Recusada: "destructive", Perdido: "destructive", Crítico: "destructive", Inativo: "muted",
  Parcial: "primary", Vencido: "destructive", Concluído: "success", Concluída: "success", Resolvido: "success", Fechado: "muted", Aprovado: "success", Reprovado: "destructive",
  "Em revisão": "warning", "Em andamento": "primary", "Em atendimento": "primary", "A fazer": "muted", Aberto: "warning", Alta: "destructive", Urgente: "destructive", Média: "warning", Baixa: "muted", "Sem plano": "muted", Atrasada: "destructive", Ajustar: "warning", Planejamento: "muted", Pausado: "muted",
};
export function StatusBadge({ value }: { value: string | null | undefined }) {
  if (!value) return <span className="text-muted-foreground">—</span>;
  const t = TONES[STATUS_TONE[value] ?? "muted"];
  return <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${t}`}>{value}</span>;
}
