import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Diagnostico, Simulacao } from '../data/types';
import { MENSAGENS_ERRO_SERVICO_IA } from '../services/geminiService';
import { obterSimulacoes, salvarSimulacao } from '../services/storageService';
import { ResultadoPage } from './ResultadoPage';

const DIAG_NOVO: Diagnostico = {
  resumo: 'Resumo gerado pela IA',
  sugestoes: ['Sugestão nova'],
  rendaExtra: ['Renda extra nova'],
  planoAcao: ['Passo novo'],
};

const DIAG_ANTIGO: Diagnostico = {
  resumo: 'Resumo salvo anteriormente',
  sugestoes: ['Sugestão antiga'],
  rendaExtra: ['Renda extra antiga'],
  planoAcao: ['Passo antigo'],
};

function criarSimulacao(sobrescrever: Partial<Simulacao> = {}): Simulacao {
  return {
    id: 'sim-1',
    criadoEm: new Date(2024, 0, 10, 12, 0, 0).toISOString(),
    renda: 5000,
    gastosFixos: 2000,
    gastosVariaveis: 1000,
    objetivo: { tipo: 'viagem', descricao: 'Viagem de teste', valorAlvo: 12000, prazoMeses: 12 },
    ...sobrescrever,
  };
}

function respostaGemini(diagnostico: Diagnostico = DIAG_NOVO): Response {
  const corpo = {
    candidates: [{ content: { parts: [{ text: JSON.stringify(diagnostico) }] } }],
  };
  return new Response(JSON.stringify(corpo), { status: 200 });
}

function respostaStatus(status: number): Response {
  return new Response('{}', { status });
}

/** fetch que só termina quando o signal é abortado (rejeita com AbortError). */
function fetchPendente() {
  return vi.fn((_url: unknown, init?: RequestInit) => {
    return new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () =>
        reject(new DOMException('abortado', 'AbortError')),
      );
    });
  });
}

function renderizar(id = 'sim-1', estrito = false) {
  const arvore = (
    <MemoryRouter initialEntries={[`/resultado/${id}`]}>
      <Routes>
        <Route path="/resultado/:id" element={<ResultadoPage />} />
      </Routes>
    </MemoryRouter>
  );
  return render(estrito ? <StrictMode>{arvore}</StrictMode> : arvore);
}

describe('ResultadoPage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubEnv('VITE_GEMINI_API_KEY', 'chave-de-teste');
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  describe('carregamento', () => {
    it('exibe Skeletons e região aria-live enquanto gera o diagnóstico', () => {
      salvarSimulacao(criarSimulacao());
      vi.stubGlobal('fetch', fetchPendente());

      const { container } = renderizar();

      expect(screen.getByTestId('skeletons-diagnostico')).toBeInTheDocument();
      expect(screen.getAllByTestId('skeleton-cartao')).toHaveLength(4);
      const regiao = container.querySelector('[aria-live="polite"]');
      expect(regiao).not.toBeNull();
      expect(regiao).toHaveTextContent('Gerando seu diagnóstico...');
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  describe('erros do Servico_IA', () => {
    const casosHttp: Array<[string, number]> = [
      ['limite-uso', 429],
      ['chave-invalida', 401],
      ['indisponibilidade', 503],
    ];

    it.each(casosHttp)(
      'exibe alerta para %s (HTTP %i) com "Tentar novamente"',
      async (tipo, status) => {
        salvarSimulacao(criarSimulacao());
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respostaStatus(status)));

        renderizar();

        const alerta = await screen.findByRole('alert');
        expect(alerta).toHaveTextContent(
          MENSAGENS_ERRO_SERVICO_IA[tipo as keyof typeof MENSAGENS_ERRO_SERVICO_IA],
        );
        expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeEnabled();
        expect(screen.queryByTestId('skeletons-diagnostico')).not.toBeInTheDocument();
      },
    );

    it('configuracao: chave ausente exibe instrução de .env sem chamar fetch', async () => {
      vi.stubEnv('VITE_GEMINI_API_KEY', '');
      salvarSimulacao(criarSimulacao());
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);

      renderizar();

      const alerta = await screen.findByRole('alert');
      expect(alerta).toHaveTextContent(MENSAGENS_ERRO_SERVICO_IA.configuracao);
      expect(alerta).toHaveTextContent('.env');
      expect(alerta).toHaveTextContent('VITE_GEMINI_API_KEY');
      expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('conexao: falha de rede exibe alerta com "Tentar novamente"', async () => {
      salvarSimulacao(criarSimulacao());
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

      renderizar();

      const alerta = await screen.findByRole('alert');
      expect(alerta).toHaveTextContent(MENSAGENS_ERRO_SERVICO_IA.conexao);
      expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
    });

    it('tempo-esgotado: sem resposta em 30 s exibe alerta com "Tentar novamente"', async () => {
      vi.useFakeTimers();
      salvarSimulacao(criarSimulacao());
      vi.stubGlobal('fetch', fetchPendente());

      renderizar();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(30_000);
      });

      expect(screen.getByRole('alert')).toHaveTextContent(
        MENSAGENS_ERRO_SERVICO_IA['tempo-esgotado'],
      );
      expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
    });

    it('resposta-invalida: JSON fora do formato exibe alerta com "Tentar novamente"', async () => {
      salvarSimulacao(criarSimulacao());
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(respostaGemini({ resumo: '' } as unknown as Diagnostico)),
      );

      renderizar();

      const alerta = await screen.findByRole('alert');
      expect(alerta).toHaveTextContent(MENSAGENS_ERRO_SERVICO_IA['resposta-invalida']);
      expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
    });

    it('"Tentar novamente" refaz a chamada e exibe o diagnóstico em caso de sucesso', async () => {
      salvarSimulacao(criarSimulacao());
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(respostaStatus(503))
        .mockResolvedValueOnce(respostaGemini());
      vi.stubGlobal('fetch', fetchMock);

      renderizar();
      await screen.findByRole('alert');
      fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));

      expect(await screen.findByText('Resumo gerado pela IA')).toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
  });

  describe('sucesso', () => {
    it('exibe os 4 cartões e persiste o diagnóstico', async () => {
      salvarSimulacao(criarSimulacao());
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respostaGemini()));

      renderizar();

      expect(await screen.findByText('Resumo gerado pela IA')).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Resumo' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Sugestões práticas' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Ideias de renda extra' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Plano de ação' })).toBeInTheDocument();
      expect(screen.getByText('Sugestão nova')).toBeInTheDocument();
      expect(screen.getByText('Renda extra nova')).toBeInTheDocument();
      expect(screen.getByText('Passo novo')).toBeInTheDocument();
      expect(screen.queryByTestId('skeletons-diagnostico')).not.toBeInTheDocument();
      expect(obterSimulacoes()[0].diagnostico).toEqual(DIAG_NOVO);
    });
  });

  describe('Gerar novamente', () => {
    it('substitui o diagnóstico exibido e salvo pelo novo', async () => {
      salvarSimulacao(criarSimulacao({ diagnostico: DIAG_ANTIGO }));
      const fetchMock = vi.fn().mockResolvedValue(respostaGemini());
      vi.stubGlobal('fetch', fetchMock);

      renderizar();
      expect(screen.getByText('Resumo salvo anteriormente')).toBeInTheDocument();
      expect(fetchMock).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole('button', { name: 'Gerar novamente' }));

      expect(await screen.findByText('Resumo gerado pela IA')).toBeInTheDocument();
      expect(screen.queryByText('Resumo salvo anteriormente')).not.toBeInTheDocument();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(obterSimulacoes()[0].diagnostico).toEqual(DIAG_NOVO);
    });

    it('preserva o diagnóstico anterior quando a nova geração falha', async () => {
      salvarSimulacao(criarSimulacao({ diagnostico: DIAG_ANTIGO }));
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respostaStatus(500)));

      renderizar();
      fireEvent.click(screen.getByRole('button', { name: 'Gerar novamente' }));

      const alerta = await screen.findByRole('alert');
      expect(alerta).toHaveTextContent(MENSAGENS_ERRO_SERVICO_IA.indisponibilidade);
      expect(screen.getByText('Resumo salvo anteriormente')).toBeInTheDocument();
      expect(screen.getByText('Passo antigo')).toBeInTheDocument();
      expect(obterSimulacoes()[0].diagnostico).toEqual(DIAG_ANTIGO);
    });
  });

  describe('ciclo de vida', () => {
    it('faz exatamente uma chamada ao fetch sob React.StrictMode', async () => {
      salvarSimulacao(criarSimulacao());
      const fetchMock = vi.fn().mockResolvedValue(respostaGemini());
      vi.stubGlobal('fetch', fetchMock);

      renderizar('sim-1', true);

      expect(await screen.findByText('Resumo gerado pela IA')).toBeInTheDocument();
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('cancela a requisição ao desmontar, sem exibir erro', async () => {
      salvarSimulacao(criarSimulacao());
      const fetchMock = fetchPendente();
      vi.stubGlobal('fetch', fetchMock);

      const { unmount } = renderizar();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const signal = fetchMock.mock.calls[0][1]?.signal as AbortSignal;
      expect(signal.aborted).toBe(false);

      unmount();

      await waitFor(() => expect(signal.aborted).toBe(true));
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(obterSimulacoes()[0].diagnostico).toBeUndefined();
    });

    it('simulação inexistente exibe mensagem e não chama fetch', () => {
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);

      renderizar('nao-existe');

      expect(screen.getByRole('heading', { name: 'Simulação não encontrada' })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Ir para o histórico' })).toBeInTheDocument();
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('diagnóstico já salvo é exibido sem chamar fetch', () => {
      salvarSimulacao(criarSimulacao({ diagnostico: DIAG_ANTIGO }));
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);

      renderizar();

      expect(screen.getByText('Resumo salvo anteriormente')).toBeInTheDocument();
      expect(screen.queryByTestId('skeletons-diagnostico')).not.toBeInTheDocument();
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });
});
