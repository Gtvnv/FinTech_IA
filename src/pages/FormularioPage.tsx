import type { FormEvent } from 'react';
import { BarraProgresso } from '../components/features/BarraProgresso';
import { EtapaGastos, EtapaObjetivo, EtapaRenda } from '../components/features/EtapasFormulario';
import { Button } from '../components/shared/Button';
import { useFormularioSimulacao } from '../hooks/useFormularioSimulacao';

export function FormularioPage() {
  const {
    etapa,
    totalEtapas,
    progresso,
    valores,
    erros,
    erroSalvar,
    salvando,
    alterarCampo,
    avancar,
    voltar,
    concluir,
    registrarCampo,
  } = useFormularioSimulacao();

  const ultimaEtapa = etapa === totalEtapas;
  const propsEtapa = { valores, erros, alterarCampo, registrarCampo };

  function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (ultimaEtapa) {
      concluir();
    } else {
      avancar();
    }
  }

  return (
    <section className="mx-auto flex max-w-xl flex-col gap-6 px-4 py-8">
      <h1 className="text-2xl font-bold text-texto">Nova simulação</h1>
      <BarraProgresso etapaAtual={etapa} totalEtapas={totalEtapas} porcentagem={progresso} />

      <form onSubmit={aoEnviar} noValidate className="flex flex-col gap-6">
        {etapa === 1 ? <EtapaRenda {...propsEtapa} /> : null}
        {etapa === 2 ? <EtapaGastos {...propsEtapa} /> : null}
        {etapa === 3 ? <EtapaObjetivo {...propsEtapa} /> : null}

        {erroSalvar !== null ? (
          <p role="alert" className="text-erro">
            {erroSalvar}
          </p>
        ) : null}

        <div className="flex justify-between gap-3">
          <Button variante="secundaria" onClick={voltar} disabled={etapa === 1 || salvando}>
            Voltar
          </Button>
          <Button type="submit" disabled={salvando}>
            {ultimaEtapa ? (salvando ? 'Salvando...' : 'Concluir') : 'Avançar'}
          </Button>
        </div>
      </form>
    </section>
  );
}
