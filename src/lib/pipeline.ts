/** Funil comercial da NER (mesmas etapas do sistema original). */
export const STAGES = [
  { name: "Novo lead", probability: 10 },
  { name: "Qualificação", probability: 25 },
  { name: "Reunião", probability: 40 },
  { name: "Proposta enviada", probability: 60 },
  { name: "Negociação", probability: 80 },
  { name: "Ganho", probability: 100 },
] as const;

export function moveStage(current: string, dir: -1 | 1): { stage: string; probability: number } | null {
  const i = STAGES.findIndex((s) => s.name === current);
  const next = STAGES[i + dir];
  if (i < 0 || !next) return null;
  return { stage: next.name, probability: next.probability };
}
