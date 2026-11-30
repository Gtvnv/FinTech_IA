import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import { PERGUNTA_CHAT_TAMANHO_MAXIMO } from '../../data/limites';
import type { Diagnostico, Simulacao } from '../../data/types';
import { useChatEducador } from '../../hooks/useChatEducador';
import { Button, Input } from '../shared';
import { ErroDiagnostico } from './ErroDiagnostico';

export interface ChatEducadorProps {
  simulacao: Simulacao;
  diagnostico: Diagnostico;
}

export function ChatEducador({ simulacao, diagnostico }: ChatEducadorProps) {
  const { mensagens, digitando, erro, erroArmazenamento, enviar, tentarNovamente, limparConversa } =
    useChatEducador(simulacao, diagnostico);
  const [texto, setTexto] = useState('');
  const [erroCampo, setErroCampo] = useState<string | undefined>(undefined);
  const [confirmandoLimpeza, setConfirmandoLimpeza] = useState(false);
  const fimRef = useRef<HTMLDivElement | null>(null);

  // Rola até a última mensagem (jsdom não implementa scrollIntoView).
  useEffect(() => {
    const fim = fimRef.current;
    if (fim !== null && typeof fim.scrollIntoView === 'function') {
      fim.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [mensagens, digitando, erro]);

  const excedeu = texto.length > PERGUNTA_CHAT_TAMANHO_MAXIMO;

  function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (digitando) return;
    const resultado = enviar(texto);
    if (resultado.valido) {
      setTexto('');
      setErroCampo(undefined);
    } else {
      setErroCampo(resultado.erro);
    }
  }

  function confirmarLimpeza() {
    limparConversa();
    setConfirmandoLimpeza(false);
  }

  return (
    <section
      aria-labelledby="chat-educador-titulo"
      className="flex flex-col gap-4 rounded-lg border border-borda bg-superficie p-4"
    >
      <h2 id="chat-educador-titulo" className="text-xl font-bold text-texto">
        Converse com o Educador Financeiro
      </h2>

      <p className="text-sm text-texto">
        As respostas têm caráter educativo e não são recomendação financeira individualizada.
      </p>

      <div
        role="log"
        aria-label="Conversa com o Educador Financeiro"
        className="flex max-h-96 flex-col gap-3 overflow-y-auto"
      >
        {mensagens.map((mensagem) => {
          const doUsuario = mensagem.papel === 'usuario';
          return (
            <div
              key={mensagem.id}
              data-testid={doUsuario ? 'mensagem-usuario' : 'mensagem-educador'}
              className={`flex flex-col ${doUsuario ? 'items-end' : 'items-start'}`}
            >
              <span className="text-xs font-semibold text-texto">
                {doUsuario ? 'Você' : 'Educador'}
              </span>
              <p
                className={`max-w-[85%] whitespace-pre-wrap rounded-lg border px-3 py-2 ${
                  doUsuario
                    ? 'border-transparent bg-primaria text-primaria-texto'
                    : 'border-borda bg-fundo text-texto'
                }`}
              >
                {mensagem.texto}
              </p>
            </div>
          );
        })}

        {digitando ? (
          <div data-testid="indicador-digitando" className="max-w-[85%]">
            <span className="sr-only" role="status">
              O Educador está digitando...
            </span>
            <div aria-hidden="true" className="rounded-lg border border-borda bg-fundo px-3 py-2">
              <Skeleton width={160} count={2} />
            </div>
          </div>
        ) : null}

        <div ref={fimRef} />
      </div>

      {erro !== null ? (
        <ErroDiagnostico erro={erro} aoTentarNovamente={tentarNovamente} desabilitado={digitando} />
      ) : null}

      {erroArmazenamento !== null ? (
        <p role="alert" className="text-sm text-erro">
          {erroArmazenamento}
        </p>
      ) : null}

      <form onSubmit={aoEnviar} className="flex flex-col gap-2" noValidate>
        <Input
          label="Sua pergunta"
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
          error={erroCampo}
          autoComplete="off"
        />
        <p className={`text-sm ${excedeu ? 'text-erro' : 'text-texto'}`}>
          {texto.length}/{PERGUNTA_CHAT_TAMANHO_MAXIMO} caracteres
          {excedeu ? ` — limite de ${PERGUNTA_CHAT_TAMANHO_MAXIMO} caracteres excedido` : ''}
        </p>
        <div>
          <Button type="submit" disabled={digitando}>
            Enviar
          </Button>
        </div>
      </form>

      {mensagens.length > 0 ? (
        <div className="flex flex-wrap items-center gap-3">
          {confirmandoLimpeza ? (
            <>
              <span className="text-texto">Limpar toda a conversa?</span>
              <Button variante="perigo" onClick={confirmarLimpeza}>
                Confirmar
              </Button>
              <Button variante="secundaria" onClick={() => setConfirmandoLimpeza(false)}>
                Cancelar
              </Button>
            </>
          ) : (
            <Button variante="secundaria" onClick={() => setConfirmandoLimpeza(true)}>
              Limpar conversa
            </Button>
          )}
        </div>
      ) : null}
    </section>
  );
}
