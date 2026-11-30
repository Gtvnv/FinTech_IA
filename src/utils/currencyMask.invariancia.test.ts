import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { digitosParaCentavos } from './currencyMask';

describe('currencyMask: invariância a caracteres não numéricos', () => {
  // Feature: planejai-educador-financeiro, Property 3: Caracteres não numéricos são invariantes para a máscara
  // **Validates: Requirements 6.3**
  it('digitosParaCentavos(s) === digitosParaCentavos(s sem caracteres não numéricos)', () => {
    fc.assert(
      fc.property(fc.string({ unit: 'binary', maxLength: 40 }), (s) => {
        const apenasDigitos = s.replace(/[^0-9]/g, '');
        expect(digitosParaCentavos(s)).toBe(digitosParaCentavos(apenasDigitos));
      }),
      { numRuns: 200 },
    );
  });

  it('também vale para mistura de dígitos, separadores e símbolos', () => {
    const misto = fc
      .array(
        fc.oneof(
          fc.constantFrom(...'0123456789'.split('')),
          fc.constantFrom('R', '$', ' ', '.', ',', '-', 'a'),
        ),
        {
          maxLength: 30,
        },
      )
      .map((a) => a.join(''));
    fc.assert(
      fc.property(misto, (s) => {
        expect(digitosParaCentavos(s)).toBe(digitosParaCentavos(s.replace(/[^0-9]/g, '')));
      }),
      { numRuns: 200 },
    );
  });
});
