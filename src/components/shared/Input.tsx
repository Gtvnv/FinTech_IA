import { useId } from 'react';
import type { InputHTMLAttributes } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export function Input({ label, error, id, className = '', ...resto }: InputProps) {
  const idGerado = useId();
  const idCampo = id ?? idGerado;
  const idErro = `${idCampo}-erro`;
  const temErro = Boolean(error);

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={idCampo} className="font-medium text-texto">
        {label}
      </label>
      <input
        {...resto}
        id={idCampo}
        aria-invalid={temErro ? 'true' : undefined}
        aria-describedby={temErro ? idErro : undefined}
        className={`min-h-11 rounded-lg border border-borda bg-fundo px-3 py-2 text-texto ${className}`.trim()}
      />
      {temErro ? (
        <p id={idErro} className="text-sm text-erro">
          {error}
        </p>
      ) : null}
    </div>
  );
}
