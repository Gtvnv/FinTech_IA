import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Simulacao } from '../data/types';
import { construirPromptDiagnostico } from './promptBuilder';

const CENTAVOS_MAX = 99_999_999_999; // 999.999.999,99

const valorMonetario = (minCentavos: number) =>
  fc.integer({ min: minCentavos, max: CENTAVOS_MAX }).map((c) => c / 100);

const simulacaoArb: fc.Arbitrary<Simulacao> = fc.record({
  id: fc.uuid(),
  criadoEm: fc
    .date({ min: new Date('2000-01-01'), max: new Date('2100-01-01'), noInvalidDate: true })
    .map((d) => d.toISOString()),
  renda: valorMonetario(1),
  gastosFixos: valorMonetario(0),
  gastosVariaveis: valorMonetario(0),
  objetivo: fc.record({
    tipo: fc.constantFrom('viagem' as const, 'compra' as const, 'outro' as const),
    descricao: fc.string({ minLength: 1, maxLength: 200 }),
    valorAlvo: valorMonetario(1),
    prazoMeses: fc.integer({ min: 1, max: 600 }),
  }),
});

describe('promptBuilder - determinismo', () => {
  // Feature: planejai-educador-financeiro, Property 15: Determinismo do Construtor_Prompt
  it('construirPromptDiagnostico devolve strings identicas em duas chamadas com os mesmos dados', () => {
    // **Validates: Requirements 8.5, 8.7**
    fc.assert(
      fc.property(simulacaoArb, (simulacao) => {
        const copia = structuredClone(simulacao);

        const primeiro = construirPromptDiagnostico(simulacao);
        const segundo = construirPromptDiagnostico(simulacao);
        const daCopia = construirPromptDiagnostico(copia);

        expect(segundo).toBe(primeiro);
        expect(daCopia).toBe(primeiro);
        // A funcao nao deve mutar a entrada.
        expect(simulacao).toEqual(copia);
      }),
      { numRuns: 100 },
    );
  });
});
