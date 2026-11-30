import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { digitosParaCentavos, formatarBRL } from './currencyMask';

describe('currencyMask: dígitos como centavos', () => {
  // Feature: planejai-educador-financeiro, Property 2: Dígitos digitados são interpretados como centavos
  // **Validates: Requirements 6.1, 6.2**
  it('formata dígitos como R$ <milhares>,<dois dígitos> com valor x100 igual ao número dos dígitos', () => {
    const digitos = fc
      .array(fc.constantFrom(...'0123456789'.split('')), { minLength: 1, maxLength: 14 })
      .map((a) => a.join(''));

    fc.assert(
      fc.property(digitos, (entrada) => {
        const texto = formatarBRL(digitosParaCentavos(entrada) / 100);

        const m = /^R\$ (\d{1,3}(?:\.\d{3})*),(\d{2})$/.exec(texto);
        expect(m).not.toBeNull();

        // Valor ×100 calculado sem ponto flutuante: reais (sem milhar) + centavos.
        const reais = m![1].replace(/\./g, '');
        const valorVezes100 = BigInt(reais) * 100n + BigInt(m![2]);
        expect(valorVezes100).toBe(BigInt(entrada));
      }),
      { numRuns: 100 },
    );
  });
});
