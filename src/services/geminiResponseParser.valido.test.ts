import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { parsearDiagnostico, validarDiagnostico } from './geminiResponseParser';

const textoNaoVazio = fc.string({ minLength: 1, maxLength: 80 }).filter((s) => s.trim().length > 0);
const lista = (min: number) => fc.array(textoNaoVazio, { minLength: min, maxLength: 20 });

const corpoValido = fc.record({
  resumo: textoNaoVazio,
  sugestoes: lista(1),
  rendaExtra: lista(0),
  planoAcao: lista(1),
});

describe('geminiResponseParser - parsing válido', () => {
  // Feature: planejai-educador-financeiro, Property 19: Parsing válido do corpo de resposta do Gemini
  // **Validates: Requirements 9.4**
  it('retorna Diagnostico com campos exatamente iguais ao corpo JSON válido', () => {
    fc.assert(
      fc.property(corpoValido, (corpo) => {
        expect(parsearDiagnostico(JSON.stringify(corpo))).toEqual(corpo);
        expect(validarDiagnostico(corpo)).toEqual(corpo);
      }),
      { numRuns: 100 },
    );
  });

  it('aceita rendaExtra vazia', () => {
    const corpo = { resumo: 'r', sugestoes: ['a'], rendaExtra: [], planoAcao: ['b'] };
    expect(parsearDiagnostico(JSON.stringify(corpo))).toEqual(corpo);
  });
});
