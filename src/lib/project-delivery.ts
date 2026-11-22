export function projectDelivery<T extends { organization_id: string; project_id: string | null; status: string }>(project: { id: string; organization_id: string }, rows: T[]) {
  const active = rows.filter(r => r.organization_id === project.organization_id && r.project_id === project.id && r.status !== "Cancelado");
  const delivered = active.filter(r => r.status === "Concluído");
  const pending = active.filter(r => r.status !== "Concluído");
  return { delivered, pending, percent: active.length ? Math.round(delivered.length / active.length * 100) : 0 };
}