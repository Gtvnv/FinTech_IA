import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { selecionarModelo, MODELO_GEMINI_PADRAO } from './geminiService';

describe('selecionarModelo', () => {
  // Feature: planejai-educador-financeiro, Property 18: Seleção de modelo com padrão
  // **Validates: Requirements 9.2, 9.3**
  it('Property 18: retorna a string quando não vazia', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (s) => {
        expect(selecionarModelo(s)).toBe(s);
      }),
      { numRuns: 100 },
    );
  });

  // Feature: planejai-educador-financeiro, Property 18: Seleção de modelo com padrão
  it('Property 18: retorna o modelo padrão quando vazia ou undefined', () => {
    fc.assert(
      fc.property(fc.constantFrom('', undefined), (s) => {
        expect(selecionarModelo(s)).toBe(MODELO_GEMINI_PADRAO);
      }),
      { numRuns: 100 },
    );
  });
});
