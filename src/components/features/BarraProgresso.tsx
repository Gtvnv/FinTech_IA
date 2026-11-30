export interface BarraProgressoProps {
  /** Número da etapa atual (1 a `totalEtapas`). */
  etapaAtual: number;
  totalEtapas: number;
  /** Porcentagem de progresso (0 a 100). */
  porcentagem: number;
}

export function BarraProgresso({ etapaAtual, totalEtapas, porcentagem }: BarraProgressoProps) {
  const valorAtual = Math.min(Math.max(etapaAtual, 1), totalEtapas);
  const largura = Math.min(Math.max(porcentagem, 0), 100);
  const texto = `Etapa ${valorAtual} de ${totalEtapas}`;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-sm text-texto">
        <span className="font-medium">{texto}</span>
        <span>{porcentagem}%</span>
      </div>
      <div
        role="progressbar"
        aria-label="Progresso do formulário"
        aria-valuemin={1}
        aria-valuemax={totalEtapas}
        aria-valuenow={valorAtual}
        aria-valuetext={`${texto}, ${porcentagem}% concluído`}
        className="h-2 w-full overflow-hidden rounded-full bg-borda"
      >
        <div className="h-full bg-primaria transition-[width]" style={{ width: `${largura}%` }} />
      </div>
    </div>
  );
}
