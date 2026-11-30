import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { validarGasto, validarValorAlvo } from './validation';

const MAX_CENTAVOS = 99_999_999_999; // 999.999.999,99
const RUNS = { numRuns: 200 };

// Valores com no máximo 2 casas (centavos inteiros), dentro e fora da faixa.
const centavos = fc.oneof(
  fc.integer({ min: -1_000, max: 1_000 }),
  fc.integer({ min: MAX_CENTAVOS - 1_000, max: MAX_CENTAVOS + 1_000 }),
  fc.integer({ min: -100_000_000_000, max: 200_000_000_000 }),
);

// Valores com 3 casas decimais efetivas (último dígito de milésimo != 0).
const milesimos = fc
  .tuple(fc.integer({ min: 0, max: 99_999_999_999 }), fc.integer({ min: 1, max: 9 }))
  .map(([c, d]) => (c * 10 + d) / 1000);

describe('validação de gasto e valor-alvo', () => {
  // Feature: planejai-educador-financeiro, Property 6: Validação de faixa de gastos e de valor-alvo
  // **Validates: Requirements 5.7, 5.8**
  it('validarGasto é válido sse 0 <= n <= 999.999.999,99 com até 2 casas', () => {
    fc.assert(
      fc.property(centavos, (c) => {
        const esperado = c >= 0 && c <= MAX_CENTAVOS;
        expect(validarGasto(c / 100).valido).toBe(esperado);
      }),
      RUNS,
    );
    fc.assert(
      fc.property(milesimos, (n) => {
        expect(validarGasto(n).valido).toBe(false);
      }),
      RUNS,
    );
    for (const n of [NaN, Infinity, -Infinity]) {
      expect(validarGasto(n).valido).toBe(false);
    }
  });

  // Feature: planejai-educador-financeiro, Property 6: Validação de faixa de gastos e de valor-alvo
  // **Validates: Requirements 5.7, 5.8**
  it('validarValorAlvo é válido sse 0 < n <= 999.999.999,99 com até 2 casas', () => {
    fc.assert(
      fc.property(centavos, (c) => {
        const esperado = c > 0 && c <= MAX_CENTAVOS;
        expect(validarValorAlvo(c / 100).valido).toBe(esperado);
      }),
      RUNS,
    );
    fc.assert(
      fc.property(milesimos, (n) => {
        expect(validarValorAlvo(n).valido).toBe(false);
      }),
      RUNS,
    );
    for (const n of [NaN, Infinity, -Infinity]) {
      expect(validarValorAlvo(n).valido).toBe(false);
    }
  });
});
