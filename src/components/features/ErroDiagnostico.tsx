import type { ErroServicoIA } from '../../data/types';
import { MENSAGENS_ERRO_SERVICO_IA } from '../../services/geminiService';
import { Button } from '../shared';

export interface ErroDiagnosticoProps {
  erro: ErroServicoIA;
  aoTentarNovamente: () => void;
  /** Desabilita o botão enquanto há nova solicitação em andamento. */
  desabilitado?: boolean;
}

export function ErroDiagnostico({
  erro,
  aoTentarNovamente,
  desabilitado = false,
}: ErroDiagnosticoProps) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-lg border border-borda bg-superficie p-4 text-erro"
    >
      <p className="font-semibold">{MENSAGENS_ERRO_SERVICO_IA[erro.tipo]}</p>
      {erro.tipo === 'configuracao' ? (
        <p className="text-texto">
          Crie um arquivo <code>.env</code> a partir do <code>.env.example</code> e preencha{' '}
          <code>VITE_GEMINI_API_KEY</code> com a sua chave. Depois, reinicie o servidor de
          desenvolvimento.
        </p>
      ) : null}
      <div>
        <Button variante="secundaria" onClick={aoTentarNovamente} disabled={desabilitado}>
          Tentar novamente
        </Button>
      </div>
    </div>
  );
}
