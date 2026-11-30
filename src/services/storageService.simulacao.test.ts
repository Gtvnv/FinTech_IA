import fc from 'fast-check';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Diagnostico, Simulacao } from '../data/types';
import { obterSimulacoes, salvarSimulacao } from './storageService';

const CENTAVOS_MAX = 99_999_999_999; // 999.999.999,99

const valorMonetario = (minCentavos: number) =>
  fc.integer({ min: minCentavos, max: CENTAVOS_MAX }).map((c) => c / 100);

const diagnosticoArb: fc.Arbitrary<Diagnostico> = fc.record({
  resumo: fc.string({ maxLength: 300 }),
  sugestoes: fc.array(fc.string({ maxLength: 100 }), { maxLength: 6 }),
  rendaExtra: fc.array(fc.string({ maxLength: 100 }), { maxLength: 6 }),
  planoAcao: fc.array(fc.string({ maxLength: 100 }), { maxLength: 6 }),
});

const simulacaoArb: fc.Arbitrary<Simulacao> = fc
  .record({
    id: fc.uuid(),
    criadoEm: fc
      .date({ min: new Date('2000-01-01'), max: new Date('2100-01-01'), noInvalidDate: true })
      .map((d) => d.toISOString()),
    renda: valorMonetario(1), // > 0
    gastosFixos: valorMonetario(0),
    gastosVariaveis: valorMonetario(0),
    objetivo: fc.record({
      tipo: fc.constantFrom('viagem' as const, 'compra' as const, 'outro' as const),
      descricao: fc.string({ minLength: 1, maxLength: 200 }),
      valorAlvo: valorMonetario(1), // > 0
      prazoMeses: fc.integer({ min: 1, max: 600 }),
    }),
    diagnostico: fc.option(diagnosticoArb, { nil: undefined }),
  })
  .map(({ diagnostico, ...resto }) =>
    diagnostico === undefined ? resto : { ...resto, diagnostico },
  );

describe('storageService - round-trip da Simulacao', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  // Feature: planejai-educador-financeiro, Property 11: Round-trip de Simulacao no Armazenamento_Local
  it('salvar e depois ler uma Simulacao valida devolve uma Simulacao equivalente', () => {
    // **Validates: Requirements 5.11, 7.2, 7.3, 7.4**
    fc.assert(
      fc.property(simulacaoArb, (simulacao) => {
        localStorage.clear();

        const resultado = salvarSimulacao(simulacao);
        expect(resultado.sucesso).toBe(true);

        const lidas = obterSimulacoes();
        expect(lidas).toHaveLength(1);
        // toEqual: fc.record gera objetos com protótipo nulo, o que toStrictEqual rejeita.
        expect(lidas[0]).toEqual(simulacao);
      }),
      { numRuns: 100 },
    );
  });

  it('exemplo: Simulacao sem diagnostico preserva todos os campos', () => {
    const simulacao: Simulacao = {
      id: 'abc',
      criadoEm: '2024-05-01T10:00:00.000Z',
      renda: 5000.5,
      gastosFixos: 0,
      gastosVariaveis: 1234.56,
      objetivo: { tipo: 'viagem', descricao: 'Viagem', valorAlvo: 999999999.99, prazoMeses: 600 },
    };
    salvarSimulacao(simulacao);
    expect(obterSimulacoes()).toStrictEqual([simulacao]);
  });
});
