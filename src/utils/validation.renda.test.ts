import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { validarRenda } from './validation';

const LIMITE_CENTAVOS = 99_999_999_999; // 999.999.999,99

interface Caso {
  valor: number;
  esperado: boolean;
}

// Valores válidos: centavos inteiros entre 0,01 e 999.999.999,99
const validos = fc
  .integer({ min: 1, max: LIMITE_CENTAVOS })
  .map((c): Caso => ({ valor: c / 100, esperado: true }));

// Negativos (com até 2 casas ou com muitas casas)
const negativos = fc
  .oneof(
    fc.integer({ min: -LIMITE_CENTAVOS, max: -1 }).map((c) => c / 100),
    fc.double({ min: -1e12, max: -1e-9, noNaN: true }),
  )
  .map((valor): Caso => ({ valor, esperado: false }));

const zeros = fc.constantFrom(0, -0).map((valor): Caso => ({ valor, esperado: false }));

// Mais de 2 casas decimais, dentro do limite (milésimos não múltiplos de 10)
const muitasCasas = fc
  .integer({ min: 1, max: 999_999_999_989 })
  .filter((m) => m % 10 !== 0)
  .map((m): Caso => ({ valor: m / 1000, esperado: false }));

// Acima do limite, com 2 casas
const acimaDoLimite = fc
  .integer({ min: LIMITE_CENTAVOS + 1, max: 10_000_000_000_000 })
  .map((c): Caso => ({ valor: c / 100, esperado: false }));

describe('validarRenda - propriedades', () => {
  // Feature: planejai-educador-financeiro, Property 5: Validação de faixa de renda
  // **Validates: Requirements 5.6, 5.10**
  it('retorna valido:true sse 0 < valor <= 999.999.999,99 com no máximo 2 casas decimais', () => {
    fc.assert(
      fc.property(
        fc.oneof(validos, negativos, zeros, muitasCasas, acimaDoLimite),
        ({ valor, esperado }) => {
          const resultado = validarRenda(valor);
          expect(resultado.valido).toBe(esperado);
          if (!esperado) {
            expect(typeof resultado.erro).toBe('string');
            expect(resultado.erro?.length ?? 0).toBeGreaterThan(0);
          }
        },
      ),
      { numRuns: 200 },
    );
  });

  it('trata os limites e valores não finitos', () => {
    expect(validarRenda(0.01).valido).toBe(true);
    expect(validarRenda(999_999_999.99).valido).toBe(true);
    expect(validarRenda(1_000_000_000).valido).toBe(false);
    expect(validarRenda(0).valido).toBe(false);
    expect(validarRenda(10.001).valido).toBe(false);
    expect(validarRenda(Number.NaN).valido).toBe(false);
    expect(validarRenda(Number.POSITIVE_INFINITY).valido).toBe(false);
  });
});
