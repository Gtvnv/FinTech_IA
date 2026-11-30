import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { formatarBRL, parsearBRL } from './currencyMask';

// Feature: planejai-educador-financeiro, Property 1: Round-trip da máscara de moeda
describe('currencyMask: round-trip', () => {
  it('parsearBRL(formatarBRL(n)) === n para todo n >= 0 com até 2 casas e < 1e12', () => {
    // **Validates: Requirements 6.4, 6.5**
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 1e14 - 1 }), (centavos) => {
        const n = centavos / 100;
        expect(parsearBRL(formatarBRL(n))).toBe(n);
      }),
      { numRuns: 100 },
    );
  });
});
