import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { validarPrazoMeses } from './validation';

// Feature: planejai-educador-financeiro, Property 7: Validação de prazo em meses
// **Validates: Requirements 5.8, 5.9**
describe('validarPrazoMeses - Property 7', () => {
  it('é válido se, e somente se, o valor é inteiro entre 1 e 600 (inclusive)', () => {
    const valores = fc.oneof(
      fc.integer({ min: -1000, max: 1500 }),
      fc.double({ min: -1000, max: 1500, noNaN: true }),
      fc.constantFrom(0, 1, 600, 601, -1, 0.5, 1.5, 599.99),
    );
    fc.assert(
      fc.property(valores, (v) => {
        const esperado = Number.isInteger(v) && v >= 1 && v <= 600;
        expect(validarPrazoMeses(v).valido).toBe(esperado);
      }),
      { numRuns: 200 },
    );
  });

  it('rejeita NaN e infinitos', () => {
    for (const v of [NaN, Infinity, -Infinity]) {
      expect(validarPrazoMeses(v).valido).toBe(false);
    }
  });
});
