import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as fc from 'fast-check';
import type { TipoErroServicoIA } from '../data/types';
import {
  gerarDiagnostico,
  gerarRespostaChat,
  MENSAGENS_ERRO_SERVICO_IA,
  TIMEOUT_GEMINI_MS,
} from './geminiService';

const URL_GEMINI = 'https://generativelanguage.googleapis.com/v1beta/models/x:generateContent';

// Chave arbitrária: 8 a 64 caracteres sem espaços, para não colidir de forma trivial com as mensagens fixas.
const chaveArb = fc
  .stringMatching(/^[A-Za-z0-9_-]{8,64}$/)
  .filter((c) => !Object.values(MENSAGENS_ERRO_SERVICO_IA).some((m) => m.includes(c)));

type Chamada = 'diagnostico' | 'chat';
const chamadaArb = fc.constantFrom<Chamada>('diagnostico', 'chat');

async function capturarErro(chamada: Chamada, avancarTimers = false): Promise<unknown> {
  const promessa = (
    chamada === 'diagnostico' ? gerarDiagnostico('prompt') : gerarRespostaChat('prompt')
  ).then(
    () => {
      throw new Error('era esperado um erro');
    },
    (e: unknown) => e,
  );
  if (avancarTimers) await vi.advanceTimersByTimeAsync(TIMEOUT_GEMINI_MS + 1);
  return promessa;
}

/** O erro exibível (objeto inteiro, mensagem e serialização) nunca contém a chave. */
function verificarSemChave(erro: unknown, chave: string, tipoEsperado: TipoErroServicoIA): void {
  const e = erro as { tipo: TipoErroServicoIA; mensagem: string };
  expect(e.tipo).toBe(tipoEsperado);
  expect(e.mensagem.includes(chave)).toBe(false);
  expect(JSON.stringify(erro).includes(chave)).toBe(false);
  expect(String(erro).includes(chave)).toBe(false);
}

describe('Property 23: mensagens de erro nunca expõem a Chave_API', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let consoleSpies: ReturnType<typeof vi.spyOn>[];

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    consoleSpies = (['log', 'warn', 'error', 'info', 'debug'] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => undefined),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  function logsContem(chave: string): boolean {
    return consoleSpies.some((s) => JSON.stringify(s.mock.calls).includes(chave));
  }

  // Feature: planejai-educador-financeiro, Property 23: Mensagens de erro nunca expõem a Chave_API
  // **Validates: Requirements 10.4, 10.6**
  it('conexao: falha de rede que ecoa chave e URL', async () => {
    await fc.assert(
      fc.asyncProperty(chaveArb, chamadaArb, async (chave, chamada) => {
        vi.stubEnv('VITE_GEMINI_API_KEY', chave);
        fetchMock.mockReset();
        fetchMock.mockRejectedValue(
          new TypeError(`Failed to fetch ${URL_GEMINI}?key=${chave} x-goog-api-key: ${chave}`),
        );
        verificarSemChave(await capturarErro(chamada), chave, 'conexao');
        expect(logsContem(chave)).toBe(false);
      }),
      { numRuns: 100 },
    );
  });

  // Feature: planejai-educador-financeiro, Property 23: Mensagens de erro nunca expõem a Chave_API
  // **Validates: Requirements 10.4, 10.6**
  it.each([
    [429, 'limite-uso'],
    [400, 'chave-invalida'],
    [401, 'chave-invalida'],
    [403, 'chave-invalida'],
    [500, 'indisponibilidade'],
    [503, 'indisponibilidade'],
    [404, 'resposta-invalida'],
  ] as const)('status %i (%s): corpo que ecoa a chave e a URL', async (status, tipo) => {
    await fc.assert(
      fc.asyncProperty(chaveArb, chamadaArb, async (chave, chamada) => {
        vi.stubEnv('VITE_GEMINI_API_KEY', chave);
        fetchMock.mockReset();
        fetchMock.mockResolvedValue(
          new Response(
            JSON.stringify({
              error: { message: `API key not valid: ${chave}. ${URL_GEMINI}?key=${chave}` },
            }),
            {
              status,
            },
          ),
        );
        verificarSemChave(await capturarErro(chamada), chave, tipo);
        expect(logsContem(chave)).toBe(false);
      }),
      { numRuns: 100 },
    );
  });

  // Feature: planejai-educador-financeiro, Property 23: Mensagens de erro nunca expõem a Chave_API
  // **Validates: Requirements 10.4, 10.6**
  it('tempo-esgotado: requisição que nunca responde e ecoa a chave ao abortar', async () => {
    vi.useFakeTimers();
    await fc.assert(
      fc.asyncProperty(chaveArb, chamadaArb, async (chave, chamada) => {
        vi.stubEnv('VITE_GEMINI_API_KEY', chave);
        fetchMock.mockReset();
        fetchMock.mockImplementation(
          (_url: string, init: RequestInit) =>
            new Promise((_resolve, reject) => {
              init.signal?.addEventListener('abort', () =>
                reject(new DOMException(`aborted ${URL_GEMINI}?key=${chave}`, 'AbortError')),
              );
            }),
        );
        verificarSemChave(await capturarErro(chamada, true), chave, 'tempo-esgotado');
        expect(logsContem(chave)).toBe(false);
      }),
      { numRuns: 100 },
    );
  });

  // Feature: planejai-educador-financeiro, Property 23: Mensagens de erro nunca expõem a Chave_API
  // **Validates: Requirements 10.4, 10.6**
  it('resposta-invalida: status 200 com corpo que ecoa a chave', async () => {
    const corpos = (chave: string): string[] => [
      `não é json ${chave}`,
      JSON.stringify({ echo: chave }),
      JSON.stringify({ candidates: [{ content: { parts: [{ text: '' }] } }], echo: chave }),
    ];
    await fc.assert(
      fc.asyncProperty(
        chaveArb,
        chamadaArb,
        fc.integer({ min: 0, max: 2 }),
        async (chave, chamada, i) => {
          vi.stubEnv('VITE_GEMINI_API_KEY', chave);
          fetchMock.mockReset();
          fetchMock.mockResolvedValue(new Response(corpos(chave)[i], { status: 200 }));
          verificarSemChave(await capturarErro(chamada), chave, 'resposta-invalida');
          expect(logsContem(chave)).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });

  // Feature: planejai-educador-financeiro, Property 23: Mensagens de erro nunca expõem a Chave_API
  // **Validates: Requirements 10.4, 10.6**
  it('resposta-invalida: diagnóstico com texto malformado que contém a chave', async () => {
    await fc.assert(
      fc.asyncProperty(chaveArb, async (chave) => {
        vi.stubEnv('VITE_GEMINI_API_KEY', chave);
        fetchMock.mockReset();
        const corpo = { candidates: [{ content: { parts: [{ text: `{"resumo":"${chave}"}` }] } }] };
        fetchMock.mockResolvedValue(new Response(JSON.stringify(corpo), { status: 200 }));
        verificarSemChave(await capturarErro('diagnostico'), chave, 'resposta-invalida');
        expect(logsContem(chave)).toBe(false);
      }),
      { numRuns: 100 },
    );
  });
});
