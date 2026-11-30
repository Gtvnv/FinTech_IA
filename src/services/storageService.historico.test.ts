import fc from 'fast-check';
import { beforeEach, describe, expect, it } from 'vitest';
import { SIMULACOES_MAXIMO } from '../data/limites';
import type { Simulacao } from '../data/types';
import { obterSimulacoes, salvarSimulacao } from './storageService';

const T_MIN = Date.parse('2000-01-01T00:00:00.000Z');
const T_MAX = Date.parse('2100-01-01T00:00:00.000Z');

function criarSimulacao(indice: number, timestamp: number): Simulacao {
  return {
    id: `sim-${indice}`,
    criadoEm: new Date(timestamp).toISOString(),
    renda: 1000,
    gastosFixos: 100,
    gastosVariaveis: 100,
    objetivo: { tipo: 'outro', descricao: 'meta', valorAlvo: 500, prazoMeses: 10 },
  };
}

/** Lista de Simulacao com datas distintas (evita empates na ordenação) e ordem de inserção arbitrária. */
const listaArb = (minLength: number, maxLength: number): fc.Arbitrary<Simulacao[]> =>
  fc
    .uniqueArray(fc.integer({ min: T_MIN, max: T_MAX }), { minLength, maxLength })
    .map((tempos) => tempos.map((t, i) => criarSimulacao(i, t)));

describe('storageService - ordenação e limite do histórico', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  // Feature: planejai-educador-financeiro, Property 26: Ordenação e limite do histórico de simulações
  it('obterSimulacoes devolve ordem decrescente de criadoEm e no máximo 50 itens', () => {
    // **Validates: Requirements 13.1, 13.9**
    fc.assert(
      fc.property(listaArb(0, 200), (lista) => {
        localStorage.clear();
        for (const simulacao of lista) {
          expect(salvarSimulacao(simulacao).sucesso).toBe(true);
        }

        const resultado = obterSimulacoes();

        expect(resultado.length).toBeLessThanOrEqual(SIMULACOES_MAXIMO);
        expect(resultado.length).toBe(Math.min(lista.length, SIMULACOES_MAXIMO));
        for (let i = 1; i < resultado.length; i++) {
          expect(Date.parse(resultado[i - 1].criadoEm)).toBeGreaterThan(
            Date.parse(resultado[i].criadoEm),
          );
        }
      }),
      { numRuns: 100 },
    );
  });

  // Feature: planejai-educador-financeiro, Property 26: Ordenação e limite do histórico de simulações
  it('ao salvar com 50 já salvas, remove a de criadoEm mais antiga entre as existentes', () => {
    // **Validates: Requirements 13.1, 13.9**
    fc.assert(
      fc.property(listaArb(SIMULACOES_MAXIMO + 1, SIMULACOES_MAXIMO + 1), (lista) => {
        localStorage.clear();
        const existentes = lista.slice(0, SIMULACOES_MAXIMO);
        const nova = lista[SIMULACOES_MAXIMO];
        for (const simulacao of existentes) salvarSimulacao(simulacao);
        expect(obterSimulacoes()).toHaveLength(SIMULACOES_MAXIMO);

        const maisAntiga = existentes.reduce((a, b) =>
          Date.parse(b.criadoEm) < Date.parse(a.criadoEm) ? b : a,
        );

        expect(salvarSimulacao(nova).sucesso).toBe(true);

        const resultado = obterSimulacoes();
        const ids = resultado.map((s) => s.id);
        expect(resultado).toHaveLength(SIMULACOES_MAXIMO);
        expect(ids).not.toContain(maisAntiga.id);
        expect(ids).toContain(nova.id);
        for (const s of existentes) {
          if (s.id !== maisAntiga.id) expect(ids).toContain(s.id);
        }
      }),
      { numRuns: 100 },
    );
  });
});
