/** Porcentagem concluída: round((etapasConcluidas / total) * 100). */
export function calcularProgresso(etapasConcluidas: number, totalEtapas: number): number {
  if (!Number.isFinite(etapasConcluidas) || !Number.isFinite(totalEtapas) || totalEtapas <= 0) {
    return 0;
  }
  return Math.round((etapasConcluidas / totalEtapas) * 100);
}
