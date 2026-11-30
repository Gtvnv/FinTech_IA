import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Diagnostico } from '../data/types';
import { parsearDiagnostico } from './geminiResponseParser';

const textoNaoVazio = fc.string({ minLength: 1, maxLength: 80 }).filter((s) => s.trim().length > 0);
const lista = (min: number) => fc.array(textoNaoVazio, { minLength: min, maxLength: 20 });

const diagnosticoValido: fc.Arbitrary<Diagnostico> = fc.record({
  resumo: textoNaoVazio,
  sugestoes: lista(1),
  rendaExtra: lista(0),
  planoAcao: lista(1),
});

describe('geminiResponseParser - round-trip do Diagnostico', () => {
  // Feature: planejai-educador-financeiro, Property 22: Round-trip do Diagnostico (serialização e parsing)
  // **Validates: Requirements 9.13**
  it('JSON.stringify seguido de parsearDiagnostico produz Diagnostico equivalente, com a mesma ordem dos itens', () => {
    fc.assert(
      fc.property(diagnosticoValido, (diagnostico) => {
        const resultado = parsearDiagnostico(JSON.stringify(diagnostico));
        expect(resultado).toEqual(diagnostico);
        expect(resultado.sugestoes).toStrictEqual(diagnostico.sugestoes);
        expect(resultado.rendaExtra).toStrictEqual(diagnostico.rendaExtra);
        expect(resultado.planoAcao).toStrictEqual(diagnostico.planoAcao);
      }),
      { numRuns: 100 },
    );
  });
});
