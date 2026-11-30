import fc from 'fast-check';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  CHAVE_RASCUNHO,
  CHAVE_SIMULACOES,
  CHAVE_TEMA,
  lerChave,
  type ChaveArmazenamento,
} from './storageService';

const CHAVE_CHAT: ChaveArmazenamento = 'planejai:chat:sim-1';

const CHAVES: ChaveArmazenamento[] = [CHAVE_SIMULACOES, CHAVE_RASCUNHO, CHAVE_TEMA, CHAVE_CHAT];

/** Valores válidos já serializados, gravados diretamente em cada chave. */
const VALIDOS: Record<string, string> = {
  [CHAVE_SIMULACOES]: JSON.stringify([
    {
      id: 'sim-1',
      criadoEm: '2024-01-01T00:00:00.000Z',
      renda: 5000,
      gastosFixos: 2000,
      gastosVariaveis: 1000,
      objetivo: { tipo: 'viagem', descricao: 'Viagem', valorAlvo: 10000, prazoMeses: 12 },
    },
  ]),
  [CHAVE_RASCUNHO]: JSON.stringify({ etapa: 2, valores: { renda: 3000 } }),
  [CHAVE_TEMA]: JSON.stringify('escuro'),
  [CHAVE_CHAT]: JSON.stringify([
    { id: 'm1', papel: 'usuario', texto: 'Oi', criadoEm: '2024-01-01T00:00:00.000Z' },
  ]),
};

const PADRAO = { padrao: true };

/** Strings que não são JSON válido ou cujo formato nunca satisfaz nenhuma chave planejai:*. */
const conteudoCorrompido = fc.oneof(
  fc.string().filter((s) => {
    try {
      const v: unknown = JSON.parse(s);
      // Objetos/arrays arbitrários podem, em tese, ser válidos; primitivos nunca são
      // (exceto os temas válidos).
      return typeof v !== 'object' && v !== 'claro' && v !== 'escuro';
    } catch {
      return true;
    }
  }),
  fc.constantFrom(
    '{',
    '[1,2',
    'undefined',
    'null',
    '123',
    '{}',
    '[1]',
    '"x"',
    '{"etapa":99,"valores":{}}',
  ),
);

describe('storageService - chave corrompida', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  // Feature: planejai-educador-financeiro, Property 13: Chave corrompida devolve o padrão sem afetar as demais
  // **Validates: Requirements 7.5**
  it('ler chave corrompida devolve o padrão e mantém as demais chaves inalteradas', () => {
    fc.assert(
      fc.property(fc.constantFrom(...CHAVES), conteudoCorrompido, (chaveCorrompida, lixo) => {
        localStorage.clear();
        for (const chave of CHAVES) localStorage.setItem(chave, VALIDOS[chave]);
        localStorage.setItem(chaveCorrompida, lixo);

        const resultado = lerChave(chaveCorrompida, PADRAO);

        expect(resultado.valor).toBe(PADRAO);
        expect(resultado.corrompido).toBe(true);
        for (const chave of CHAVES) {
          if (chave === chaveCorrompida) continue;
          expect(localStorage.getItem(chave)).toBe(VALIDOS[chave]);
          expect(lerChave(chave, PADRAO).corrompido).toBe(false);
        }
      }),
      { numRuns: 100 },
    );
  });
});
