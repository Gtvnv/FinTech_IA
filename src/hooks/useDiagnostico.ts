import { useCallback, useEffect, useRef, useState } from 'react';
import type { Diagnostico, ErroServicoIA, Simulacao } from '../data/types';
import {
  criarErroServicoIA,
  gerarDiagnostico,
  MENSAGENS_ERRO_SERVICO_IA,
} from '../services/geminiService';
import { construirPromptDiagnostico } from '../services/promptBuilder';
import { obterSimulacoes, salvarSimulacao } from '../services/storageService';

/**
 * - `carregando`: geração inicial em andamento, sem Diagnostico para exibir.
 * - `sucesso`: Diagnostico disponível (pode estar `recarregando`).
 * - `erro`: última solicitação falhou; `diagnostico` preserva o anterior, se houver.
 * - `nao-encontrada`: a Simulacao não existe; o Servico_IA não é chamado.
 */
export type EstadoDiagnostico = 'carregando' | 'sucesso' | 'erro' | 'nao-encontrada';

export interface UseDiagnosticoResultado {
  simulacao: Simulacao | null;
  estado: EstadoDiagnostico;
  erro: ErroServicoIA | null;
  diagnostico: Diagnostico | null;
  /** Geração em andamento com um Diagnostico anterior mantido na tela. */
  recarregando: boolean;
  /** Gera novamente / tenta novamente. Ignorada enquanto há solicitação em andamento. */
  regenerar: () => void;
}

interface Requisicao {
  simulacaoId: string;
  controlador: AbortController;
}

interface Estado {
  simulacao: Simulacao | null;
  estado: EstadoDiagnostico;
  erro: ErroServicoIA | null;
  diagnostico: Diagnostico | null;
  recarregando: boolean;
}

const ESTADO_INICIAL: Estado = {
  simulacao: null,
  estado: 'carregando',
  erro: null,
  diagnostico: null,
  recarregando: false,
};

function ehErroServicoIA(valor: unknown): valor is ErroServicoIA {
  if (typeof valor !== 'object' || valor === null) return false;
  const { tipo, mensagem } = valor as { tipo?: unknown; mensagem?: unknown };
  return (
    typeof tipo === 'string' && tipo in MENSAGENS_ERRO_SERVICO_IA && typeof mensagem === 'string'
  );
}

function buscarSimulacao(simulacaoId: string): Simulacao | null {
  return obterSimulacoes().find((item) => item.id === simulacaoId) ?? null;
}

function carregarEstadoInicial(simulacaoId: string): Estado {
  const simulacao = buscarSimulacao(simulacaoId);
  if (simulacao === null) return { ...ESTADO_INICIAL, estado: 'nao-encontrada' };
  if (simulacao.diagnostico) {
    return {
      simulacao,
      estado: 'sucesso',
      erro: null,
      diagnostico: simulacao.diagnostico,
      recarregando: false,
    };
  }
  return { ...ESTADO_INICIAL, simulacao };
}

export function useDiagnostico(simulacaoId: string): UseDiagnosticoResultado {
  const [dados, setDados] = useState<Estado>(() => carregarEstadoInicial(simulacaoId));
  const [idCarregado, setIdCarregado] = useState(simulacaoId);
  const requisicaoRef = useRef<Requisicao | null>(null);
  const temporizadorAbortoRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  if (idCarregado !== simulacaoId) {
    setIdCarregado(simulacaoId);
    setDados(carregarEstadoInicial(simulacaoId));
  }

  const iniciar = useCallback((simulacao: Simulacao) => {
    if (requisicaoRef.current !== null) return;

    const requisicao: Requisicao = {
      simulacaoId: simulacao.id,
      controlador: new AbortController(),
    };
    requisicaoRef.current = requisicao;
    const descartada = () =>
      requisicao.controlador.signal.aborted || requisicaoRef.current !== requisicao;

    void (async () => {
      try {
        const prompt = construirPromptDiagnostico(simulacao);
        const novo = await gerarDiagnostico(prompt, { signal: requisicao.controlador.signal });
        if (descartada()) return;
        requisicaoRef.current = null;

        const atualizada: Simulacao = { ...simulacao, diagnostico: novo };
        salvarSimulacao(atualizada);
        setDados({
          simulacao: atualizada,
          estado: 'sucesso',
          erro: null,
          diagnostico: novo,
          recarregando: false,
        });
      } catch (causa) {
        if (descartada()) return;
        requisicaoRef.current = null;
        const erro = ehErroServicoIA(causa) ? causa : criarErroServicoIA('conexao');
        setDados((atual) => ({ ...atual, estado: 'erro', erro, recarregando: false }));
      }
    })();
  }, []);

  useEffect(() => {
    clearTimeout(temporizadorAbortoRef.current);
    temporizadorAbortoRef.current = undefined;

    const emAndamento = requisicaoRef.current;
    if (emAndamento !== null && emAndamento.simulacaoId !== simulacaoId) {
      emAndamento.controlador.abort();
      requisicaoRef.current = null;
    }

    // Remontagem imediata (StrictMode) com a mesma simulação reaproveita a requisição em andamento.
    if (requisicaoRef.current === null) {
      const simulacao = buscarSimulacao(simulacaoId);
      if (simulacao !== null && !simulacao.diagnostico) iniciar(simulacao);
    }

    return () => {
      // O aborto é adiado para que a remontagem imediata do StrictMode possa cancelá-lo,
      // mantendo exatamente uma chamada. Em desmontagem real, ele dispara em seguida.
      const pendente = requisicaoRef.current;
      if (pendente === null) return;
      temporizadorAbortoRef.current = setTimeout(() => {
        temporizadorAbortoRef.current = undefined;
        if (requisicaoRef.current === pendente) requisicaoRef.current = null;
        pendente.controlador.abort();
      }, 0);
    };
  }, [simulacaoId, iniciar]);

  const { simulacao, diagnostico } = dados;
  const regenerar = useCallback(() => {
    if (simulacao === null || requisicaoRef.current !== null) return;
    setDados((atual) => ({
      ...atual,
      erro: null,
      estado: diagnostico ? 'sucesso' : 'carregando',
      recarregando: diagnostico !== null,
    }));
    iniciar(simulacao);
  }, [simulacao, diagnostico, iniciar]);

  return { ...dados, regenerar };
}
