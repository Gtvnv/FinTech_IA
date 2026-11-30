import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { truncar, INDICADOR_TRUNCAMENTO } from './truncate';

// Strings com texto comum, emoji e pares substitutos (contagem por ponto de código)
const textoArb = fc.oneof(
  fc.string({ maxLength: 250 }),
  fc.string({ unit: 'binary', maxLength: 250 }),
  fc
    .array(fc.constantFrom('a', 'é', '😀', '👨‍👩‍👧', '𝒳', '💰'), { maxLength: 250 })
    .map((a) => a.join('')),
);

describe('truncar', () => {
  // Feature: planejai-educador-financeiro, Property 27: Truncamento de descrição no histórico
  // **Validates: Requirements 13.2**
  it('Property 27: retorna a string se ≤ 100 pontos de código, senão os 100 primeiros + indicador', () => {
    fc.assert(
      fc.property(textoArb, (texto) => {
        const pontos = Array.from(texto);
        const resultado = truncar(texto);
        if (pontos.length <= 100) {
          expect(resultado).toBe(texto);
        } else {
          expect(resultado).toBe(pontos.slice(0, 100).join('') + INDICADOR_TRUNCAMENTO);
        }
      }),
      { numRuns: 200 },
    );
  });

  it('não corta pares substitutos ao meio', () => {
    const texto = '😀'.repeat(101);
    expect(truncar(texto)).toBe('😀'.repeat(100) + INDICADOR_TRUNCAMENTO);
    expect(truncar('😀'.repeat(100))).toBe('😀'.repeat(100));
  });
});
