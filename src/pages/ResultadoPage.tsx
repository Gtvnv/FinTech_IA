import { WifiOff } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ChatEducador } from '../components/features/ChatEducador';
import { CartoesDiagnostico } from '../components/features/CartoesDiagnostico';
import { ErroDiagnostico } from '../components/features/ErroDiagnostico';
import { ResumoSimulacao } from '../components/features/ResumoSimulacao';
import { SimulacaoNaoEncontrada } from '../components/features/SimulacaoNaoEncontrada';
import { SkeletonsDiagnostico } from '../components/features/SkeletonsDiagnostico';
import { Button } from '../components/shared';
import { useDiagnostico } from '../hooks/useDiagnostico';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

const ESTILO_LINK =
  'inline-flex min-h-11 items-center justify-center rounded-lg border border-borda bg-secundaria px-4 py-2 font-semibold text-secundaria-texto hover:opacity-90';

export function ResultadoPage() {
  const { id = '' } = useParams();
  const { simulacao, estado, erro, diagnostico, recarregando, regenerar } = useDiagnostico(id);
  const online = useOnlineStatus();

  if (estado === 'nao-encontrada' || simulacao === null) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        {/* Região sempre presente no DOM, vazia fora do processamento. */}
        <div aria-live="polite" className="sr-only" />
        <SimulacaoNaoEncontrada />
      </div>
    );
  }

  const processando = estado === 'carregando' || recarregando;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <h1 className="text-2xl font-bold text-texto">Seu diagnóstico</h1>

      <div aria-live="polite" className="sr-only">
        {processando ? 'Gerando seu diagnóstico...' : ''}
      </div>

      {!online ? (
        <p
          role="status"
          className="flex items-center gap-2 rounded-lg border border-borda bg-superficie p-3 text-texto"
        >
          <WifiOff aria-hidden="true" className="size-5 shrink-0" />
          Você está sem conexão com a internet. Não será possível gerar o diagnóstico até a conexão
          voltar.
        </p>
      ) : null}

      <ResumoSimulacao simulacao={simulacao} />

      <nav aria-label="Ações" className="flex flex-wrap gap-3">
        <Link to="/" className={ESTILO_LINK}>
          Nova simulação
        </Link>
        <Link to="/historico" className={ESTILO_LINK}>
          Histórico
        </Link>
        <Button variante="secundaria" onClick={regenerar} disabled={processando}>
          Gerar novamente
        </Button>
      </nav>

      {estado === 'erro' && erro !== null ? (
        <ErroDiagnostico erro={erro} aoTentarNovamente={regenerar} desabilitado={processando} />
      ) : null}

      {diagnostico !== null ? (
        <CartoesDiagnostico diagnostico={diagnostico} />
      ) : estado === 'carregando' ? (
        <SkeletonsDiagnostico />
      ) : null}

      {diagnostico !== null ? (
        <ChatEducador simulacao={simulacao} diagnostico={diagnostico} />
      ) : null}
    </div>
  );
}
