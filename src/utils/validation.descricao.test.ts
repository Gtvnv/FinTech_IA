import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { validarDescricaoObjetivo } from './validation';

// Feature: planejai-educador-financeiro, Property 8: Validação de descrição do objetivo
// **Validates: Requirements 5.8**
describe('validarDescricaoObjetivo - Property 8', () => {
  it('é válida se, e somente se, o tamanho está entre 1 e 200 caracteres', () => {
    const textos = fc.oneof(
      fc.string({ minLength: 0, maxLength: 300 }),
      fc.string({ unit: 'grapheme-ascii', minLength: 195, maxLength: 205 }),
      fc.integer({ min: 0, max: 205 }).map((n) => 'a'.repeat(n)),
    );
    fc.assert(
      fc.property(textos, (t) => {
        const esperado = t.length >= 1 && t.length <= 200;
        expect(validarDescricaoObjetivo(t).valido).toBe(esperado);
      }),
      { numRuns: 200 },
    );
  });

  it('trata os limites 0, 1, 200 e 201', () => {
    expect(validarDescricaoObjetivo('').valido).toBe(false);
    expect(validarDescricaoObjetivo('a').valido).toBe(true);
    expect(validarDescricaoObjetivo('a'.repeat(200)).valido).toBe(true);
    expect(validarDescricaoObjetivo('a'.repeat(201)).valido).toBe(false);
  });
});
