import type { ButtonHTMLAttributes } from 'react';

export type VarianteButton = 'primaria' | 'secundaria' | 'perigo';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteButton;
}

const ESTILOS_VARIANTE: Record<VarianteButton, string> = {
  primaria: 'bg-primaria text-primaria-texto border-transparent',
  secundaria: 'bg-secundaria text-secundaria-texto border-borda',
  perigo: 'bg-perigo text-perigo-texto border-transparent',
};

export function Button({
  variante = 'primaria',
  type = 'button',
  disabled = false,
  className = '',
  children,
  ...resto
}: ButtonProps) {
  const base =
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-4 py-2 font-semibold transition-opacity';
  const estadoDesabilitado = disabled
    ? 'cursor-not-allowed opacity-60'
    : 'cursor-pointer hover:opacity-90';

  return (
    <button
      {...resto}
      type={type}
      disabled={disabled}
      className={`${base} ${ESTILOS_VARIANTE[variante]} ${estadoDesabilitado} ${className}`.trim()}
    >
      {children}
    </button>
  );
}
