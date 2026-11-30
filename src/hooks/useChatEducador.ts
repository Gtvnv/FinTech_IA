import { useCallback, useEffect, useRef, useState } from 'react';
import type { Diagnostico, ErroServicoIA, MensagemChat, Simulacao } from '../data/types';
import {
  criarErroServicoIA,
  gerarRespostaChat,
  MENSAGENS_ERRO_SERVICO_IA,
} from '../services/geminiService';
import { construirPromptChat } from '../services/promptBuilder';
import {
  obterHistoricoChat,
  removerHistoricoChat,
  salvarHistoricoChat,
} from '../services/storageService';
import { validarPerguntaChat, type ResultadoValidacao } from '../utils/validation';

export interface UseChatEducadorResultado {
  /** Conversa em ordem cronológica (da mais antiga para a mais recente). */
  mensagens: MensagemChat[];
  /** Indicador de digitação: há uma resposta em andamento. */
  digitando: boolean;
  /** Erro do Servico_IA na última pergunta; a pergunta permanece na conversa. */
  erro: ErroServicoIA | null;
  /** Falha ao salvar/remover o histórico; a conversa segue em memória. */
  erroArmazenamento: string | null;
  /**
   * Valida, adiciona a pergunta (com trim) e solicita a resposta. Quando `valido` é falso,
   * nada é enviado e o campo de entrada deve manter o texto atual.
   */
  enviar: (texto: string) => ResultadoValidacao;
  /** Reenvia a pergunta que falhou, sem duplicá-la na conversa. */
  tentarNovamente: () => void;
  /** Remove o histórico salvo e esvazia a conversa. A confirmação fica a cargo da interface. */
  limparConversa: () => void;
}

function ehErroServicoIA(valor: unknown): valor is ErroServicoIA {
  if (typeof valor !== 'object' || valor === null) return false;
  const { tipo, mensagem } = valor as { tipo?: unknown; mensagem?: unknown };
  return (
    typeof tipo === 'string' && tipo in MENSAGENS_ERRO_SERVICO_IA && typeof mensagem === 'string'
  );
}

function gerarId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function criarMensagem(papel: MensagemChat['papel'], texto: string): MensagemChat {
  return { id: gerarId(), papel, texto, criadoEm: new Date().toISOString() };
}

const MENSAGEM_PROCESSANDO = 'Aguarde a resposta atual antes de enviar outra pergunta.';
const MENSAGEM_ERRO_SALVAR =
  'Não foi possível salvar a conversa neste navegador. Ela continua disponível apenas nesta sessão.';
const MENSAGEM_ERRO_LIMPAR = 'Não foi possível limpar a conversa. Tente novamente.';

export function useChatEducador(
  simulacao: Simulacao,
  diagnostico: Diagnostico,
): UseChatEducadorResultado {
  const simulacaoId = simulacao.id;
  const [mensagens, setMensagens] = useState<MensagemChat[]>(() => obterHistoricoChat(simulacaoId));
  const [idCarregado, setIdCarregado] = useState(simulacaoId);
  const [digitando, setDigitando] = useState(false);
  const [erro, setErro] = useState<ErroServicoIA | null>(null);
  const [erroArmazenamento, setErroArmazenamento] = useState<string | null>(null);

  // Espelho síncrono da conversa: evita ler estado defasado entre envios consecutivos.
  const mensagensRef = useRef<MensagemChat[]>(mensagens);
  const idEspelhoRef = useRef(simulacaoId);
  const processandoRef = useRef(false);
  const controladorRef = useRef<AbortController | null>(null);

  if (idCarregado !== simulacaoId) {
    setIdCarregado(simulacaoId);
    setMensagens(obterHistoricoChat(simulacaoId));
    setDigitando(false);
    setErro(null);
    setErroArmazenamento(null);
  }

  // Cancela a requisição em andamento ao desmontar ou trocar de simulação.
  useEffect(() => {
    if (idEspelhoRef.current !== simulacaoId) {
      idEspelhoRef.current = simulacaoId;
      mensagensRef.current = obterHistoricoChat(simulacaoId);
    }
    return () => {
      controladorRef.current?.abort();
      controladorRef.current = null;
      processandoRef.current = false;
    };
  }, [simulacaoId]);

  const registrar = useCallback(
    (lista: MensagemChat[]) => {
      mensagensRef.current = lista;
      setMensagens(lista);
      const resultado = salvarHistoricoChat(simulacaoId, lista);
      setErroArmazenamento(resultado.sucesso ? null : MENSAGEM_ERRO_SALVAR);
    },
    [simulacaoId],
  );

  const solicitarResposta = useCallback(
    (pergunta: string, historicoAnterior: MensagemChat[]) => {
      const controlador = new AbortController();
      controladorRef.current = controlador;
      processandoRef.current = true;
      setErro(null);
      setDigitando(true);

      const descartada = () => controlador.signal.aborted || controladorRef.current !== controlador;

      void (async () => {
        try {
          const prompt = construirPromptChat(simulacao, diagnostico, historicoAnterior, pergunta);
          const texto = await gerarRespostaChat(prompt, { signal: controlador.signal });
          if (descartada()) return;
          controladorRef.current = null;
          processandoRef.current = false;
          setDigitando(false);
          registrar([...mensagensRef.current, criarMensagem('educador', texto)]);
        } catch (causa) {
          if (descartada()) return;
          controladorRef.current = null;
          processandoRef.current = false;
          setDigitando(false);
          setErro(ehErroServicoIA(causa) ? causa : criarErroServicoIA('conexao'));
        }
      })();
    },
    [simulacao, diagnostico, registrar],
  );

  const enviar = useCallback(
    (texto: string): ResultadoValidacao => {
      if (processandoRef.current) return { valido: false, erro: MENSAGEM_PROCESSANDO };
      const validacao = validarPerguntaChat(texto);
      if (!validacao.valido) return validacao;

      const pergunta = texto.trim();
      const historicoAnterior = mensagensRef.current;
      registrar([...historicoAnterior, criarMensagem('usuario', pergunta)]);
      solicitarResposta(pergunta, historicoAnterior);
      return { valido: true };
    },
    [registrar, solicitarResposta],
  );

  const tentarNovamente = useCallback(() => {
    if (processandoRef.current) return;
    const atual = mensagensRef.current;
    const ultima = atual[atual.length - 1];
    if (ultima === undefined || ultima.papel !== 'usuario') return;
    solicitarResposta(ultima.texto, atual.slice(0, -1));
  }, [solicitarResposta]);

  const limparConversa = useCallback(() => {
    const resultado = removerHistoricoChat(simulacaoId);
    if (!resultado.sucesso) {
      setErroArmazenamento(MENSAGEM_ERRO_LIMPAR);
      return;
    }
    controladorRef.current?.abort();
    controladorRef.current = null;
    processandoRef.current = false;
    mensagensRef.current = [];
    setMensagens([]);
    setDigitando(false);
    setErro(null);
    setErroArmazenamento(null);
  }, [simulacaoId]);

  return { mensagens, digitando, erro, erroArmazenamento, enviar, tentarNovamente, limparConversa };
}
