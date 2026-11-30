import { useState } from 'react';
import type { ChangeEvent } from 'react';
import { MASCARA_CENTAVOS_LIMITE_EXCLUSIVO } from '../../data/limites';
import { Input } from '../shared/Input';
import { digitosParaCentavos, formatarBRL } from '../../utils/currencyMask';

export interface CampoMonetarioProps {
  label: string;
  /** Valor em reais; `null` quando ainda não preenchido. */
  valor: number | null;
  onChange: (valor: number | null) => void;
  error?: string;
  /** Recebe um objeto com `focus` para o campo (ou `null` ao desmontar). */
  registrarFoco?: (elemento: { focus: () => void } | null) => void;
}

/** Campo de valor em reais com Mascara_Moeda: vazio durante a digitação, `R$ 0,00` ao sair vazio. */
export function CampoMonetario({
  label,
  valor,
  onChange,
  error,
  registrarFoco,
}: CampoMonetarioProps) {
  const [texto, setTexto] = useState(() => (valor === null ? '' : formatarBRL(valor)));

  function aoAlterar(evento: ChangeEvent<HTMLInputElement>) {
    const digitos = evento.target.value.replace(/\D/g, '');
    if (digitos === '') {
      setTexto('');
      onChange(null);
      return;
    }
    const centavos = digitosParaCentavos(digitos);
    if (centavos >= MASCARA_CENTAVOS_LIMITE_EXCLUSIVO) return;
    setTexto(formatarBRL(centavos / 100));
    onChange(centavos / 100);
  }

  function aoPerderFoco() {
    if (texto === '') {
      setTexto(formatarBRL(0));
      onChange(0);
    }
  }

  return (
    <div
      ref={(elemento) => {
        registrarFoco?.(
          elemento === null ? null : { focus: () => elemento.querySelector('input')?.focus() },
        );
      }}
    >
      <Input
        label={label}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="R$ 0,00"
        value={texto}
        onChange={aoAlterar}
        onBlur={aoPerderFoco}
        error={error}
      />
    </div>
  );
}
