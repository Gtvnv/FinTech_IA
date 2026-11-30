import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { aplicarEntradaMascarada, formatarBRL } from './currencyMask';
import { MASCARA_CENTAVOS_LIMITE_EXCLUSIVO } from '../data/limites';

describe('currencyMask: limite superior', () => {
  // Feature: planejai-educador-financeiro, Property 4: Limite superior da máscara nunca é excedido
  // **Validates: Requirements 6.7**
  it('tecla numérica que atingiria ou ultrapassaria 1.000.000.000.000,00 retorna o valor anterior inalterado', () => {
    // Valores exibidos válidos (centavos < limite) cujo acréscimo de qualquer dígito atinge o limite.
    const centavosMinimos = MASCARA_CENTAVOS_LIMITE_EXCLUSIVO / 10;
    const centavosArb = fc.integer({
      min: centavosMinimos,
      max: MASCARA_CENTAVOS_LIMITE_EXCLUSIVO - 1,
    });
    const teclaArb = fc.integer({ min: 0, max: 9 }).map(String);

    fc.assert(
      fc.property(centavosArb, teclaArb, (centavos, tecla) => {
        const exibido = formatarBRL(centavos / 100);
        expect(centavos * 10 + Number(tecla)).toBeGreaterThanOrEqual(
          MASCARA_CENTAVOS_LIMITE_EXCLUSIVO,
        );
        expect(aplicarEntradaMascarada(exibido, tecla)).toBe(exibido);
      }),
      { numRuns: 200 },
    );
  });

  it('valor máximo exibido R$ 999.999.999.999,99 rejeita qualquer dígito', () => {
    const maximo = 'R$ 999.999.999.999,99';
    for (const d of '0123456789') {
      expect(aplicarEntradaMascarada(maximo, d)).toBe(maximo);
    }
  });
});
