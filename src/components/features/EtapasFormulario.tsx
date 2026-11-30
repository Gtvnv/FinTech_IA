import { useId } from 'react';
import type { ChangeEvent } from 'react';
import type { TipoObjetivo } from '../../data/types';
import type {
  CampoFormulario,
  ErrosFormulario,
  ValoresFormulario,
} from '../../hooks/useFormularioSimulacao';
import { Input } from '../shared/Input';
import { CampoMonetario } from './CampoMonetario';

export interface EtapaProps {
  valores: ValoresFormulario;
  erros: ErrosFormulario;
  alterarCampo: <K extends CampoFormulario>(campo: K, valor: ValoresFormulario[K]) => void;
  registrarCampo: (campo: CampoFormulario) => (elemento: { focus: () => void } | null) => void;
}

export function EtapaRenda({ valores, erros, alterarCampo, registrarCampo }: EtapaProps) {
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-2 text-xl font-semibold text-texto">Sua renda</legend>
      <CampoMonetario
        label="Renda mensal líquida"
        valor={valores.renda}
        onChange={(v) => alterarCampo('renda', v)}
        error={erros.renda}
        registrarFoco={registrarCampo('renda')}
      />
    </fieldset>
  );
}

export function EtapaGastos({ valores, erros, alterarCampo, registrarCampo }: EtapaProps) {
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-2 text-xl font-semibold text-texto">Seus gastos</legend>
      <CampoMonetario
        label="Gastos fixos mensais"
        valor={valores.gastosFixos}
        onChange={(v) => alterarCampo('gastosFixos', v)}
        error={erros.gastosFixos}
        registrarFoco={registrarCampo('gastosFixos')}
      />
      <CampoMonetario
        label="Gastos variáveis mensais"
        valor={valores.gastosVariaveis}
        onChange={(v) => alterarCampo('gastosVariaveis', v)}
        error={erros.gastosVariaveis}
        registrarFoco={registrarCampo('gastosVariaveis')}
      />
    </fieldset>
  );
}

const TIPOS_OBJETIVO: { valor: TipoObjetivo; rotulo: string }[] = [
  { valor: 'viagem', rotulo: 'Viagem' },
  { valor: 'compra', rotulo: 'Compra' },
  { valor: 'outro', rotulo: 'Outro' },
];

function paraTipoObjetivo(texto: string): TipoObjetivo {
  return TIPOS_OBJETIVO.find((t) => t.valor === texto)?.valor ?? 'viagem';
}

export function EtapaObjetivo({ valores, erros, alterarCampo, registrarCampo }: EtapaProps) {
  const idTipo = useId();

  function aoAlterarPrazo(evento: ChangeEvent<HTMLInputElement>) {
    const digitos = evento.target.value.replace(/\D/g, '').slice(0, 4);
    alterarCampo('prazoMeses', digitos === '' ? null : Number(digitos));
  }

  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-2 text-xl font-semibold text-texto">Seu objetivo</legend>

      <div className="flex flex-col gap-1">
        <label htmlFor={idTipo} className="font-medium text-texto">
          Tipo de objetivo
        </label>
        <select
          id={idTipo}
          value={valores.tipoObjetivo}
          onChange={(e) => alterarCampo('tipoObjetivo', paraTipoObjetivo(e.target.value))}
          className="min-h-11 rounded-lg border border-borda bg-fundo px-3 py-2 text-texto"
        >
          {TIPOS_OBJETIVO.map((t) => (
            <option key={t.valor} value={t.valor}>
              {t.rotulo}
            </option>
          ))}
        </select>
      </div>

      <div
        ref={(el) => {
          registrarCampo('descricaoObjetivo')(
            el === null ? null : { focus: () => el.querySelector('input')?.focus() },
          );
        }}
      >
        <Input
          label="Descrição do objetivo"
          type="text"
          autoComplete="off"
          value={valores.descricaoObjetivo}
          onChange={(e) => alterarCampo('descricaoObjetivo', e.target.value)}
          error={erros.descricaoObjetivo}
        />
      </div>

      <CampoMonetario
        label="Valor-alvo"
        valor={valores.valorAlvo}
        onChange={(v) => alterarCampo('valorAlvo', v)}
        error={erros.valorAlvo}
        registrarFoco={registrarCampo('valorAlvo')}
      />

      <div
        ref={(el) => {
          registrarCampo('prazoMeses')(
            el === null ? null : { focus: () => el.querySelector('input')?.focus() },
          );
        }}
      >
        <Input
          label="Prazo (em meses)"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={valores.prazoMeses === null ? '' : String(valores.prazoMeses)}
          onChange={aoAlterarPrazo}
          error={erros.prazoMeses}
        />
      </div>
    </fieldset>
  );
}
