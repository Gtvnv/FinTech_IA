import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { calcularProgresso } from './progresso';

// Feature: planejai-educador-financeiro, Property 10: Cálculo de progresso da Barra_Progresso
// **Validates: Requirements 5.2, 15.3, 15.4**
describe('calcularProgresso - Property 10', () => {
  it('para 0..total concluídas, retorna round((concluidas/total)*100)', () => {
    const entrada = fc
      .integer({ min: 1, max: 1000 })
      .chain((total) => fc.tuple(fc.integer({ min: 0, max: total }), fc.constant(total)));
    fc.assert(
      fc.property(entrada, ([concluidas, total]) => {
        const p = calcularProgresso(concluidas, total);
        expect(p).toBe(Math.round((concluidas / total) * 100));
        expect(p).toBeGreaterThanOrEqual(0);
        expect(p).toBeLessThanOrEqual(100);
      }),
      { numRuns: 200 },
    );
  });

  it('0 concluídas resulta em 0 e todas concluídas em 100', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 1000 }), (total) => {
        expect(calcularProgresso(0, total)).toBe(0);
        expect(calcularProgresso(total, total)).toBe(100);
      }),
      { numRuns: 100 },
    );
  });
});
