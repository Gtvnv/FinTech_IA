import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { validarPerguntaChat } from './validation';

const espacos = fc.string({
  unit: fc.constantFrom(' ', '\t', '\n', '\r'),
  minLength: 0,
  maxLength: 20,
});
const nucleo = (n: number) => 'a'.repeat(n);

// Feature: planejai-educador-financeiro, Property 28: Validação da pergunta do chat
// **Validates: Requirements 14.2, 14.7, 14.8**
describe('validarPerguntaChat - Property 28', () => {
  it('aceita se, e somente se, o tamanho após trim está entre 1 e 500', () => {
    const textos = fc.oneof(
      fc.string({ minLength: 0, maxLength: 600 }),
      fc.string({ unit: 'grapheme-ascii', minLength: 495, maxLength: 505 }),
      fc
        .tuple(espacos, fc.integer({ min: 0, max: 505 }), espacos)
        .map(([a, n, b]) => a + nucleo(n) + b),
      espacos,
    );
    fc.assert(
      fc.property(textos, (t) => {
        const tamanho = t.trim().length;
        expect(validarPerguntaChat(t).valido).toBe(tamanho >= 1 && tamanho <= 500);
      }),
      { numRuns: 300 },
    );
  });

  it('espaços nas pontas não contam para o limite (núcleo de tamanho conhecido)', () => {
    fc.assert(
      fc.property(espacos, fc.integer({ min: 0, max: 510 }), espacos, (a, n, b) => {
        const r = validarPerguntaChat(a + nucleo(n) + b);
        expect(r.valido).toBe(n >= 1 && n <= 500);
        if (!r.valido) expect(r.erro).toBeTruthy();
      }),
      { numRuns: 200 },
    );
  });

  it('rejeita strings só de espaços', () => {
    fc.assert(
      fc.property(espacos, (e) => {
        expect(validarPerguntaChat(e).valido).toBe(false);
      }),
      { numRuns: 100 },
    );
    expect(validarPerguntaChat('   ').valido).toBe(false);
  });

  it('trata os limites 0, 1, 500 e 501', () => {
    expect(validarPerguntaChat('').valido).toBe(false);
    expect(validarPerguntaChat('a').valido).toBe(true);
    expect(validarPerguntaChat(nucleo(500)).valido).toBe(true);
    expect(validarPerguntaChat(nucleo(501)).valido).toBe(false);
    expect(validarPerguntaChat('  ' + nucleo(500) + '  ').valido).toBe(true);
    expect(validarPerguntaChat('  ' + nucleo(501) + '  ').valido).toBe(false);
  });
});
