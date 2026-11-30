import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { render, screen, cleanup } from '@testing-library/react';
import { BarraProgresso } from './BarraProgresso';
import { calcularProgresso } from '../../utils/progresso';

// Feature: planejai-educador-financeiro, Property 10: Cálculo de progresso da Barra_Progresso
// **Validates: Requirements 5.2, 15.3, 15.4**
describe('BarraProgresso - Property 10', () => {
  it('aria-valuenow é a etapa atual (1..aria-valuemax) e a porcentagem exibida segue o cálculo', () => {
    const entrada = fc
      .integer({ min: 1, max: 50 })
      .chain((total) =>
        fc.tuple(
          fc.integer({ min: 1, max: total }),
          fc.constant(total),
          fc.integer({ min: 0, max: total }),
        ),
      );
    fc.assert(
      fc.property(entrada, ([etapaAtual, total, concluidas]) => {
        const porcentagem = calcularProgresso(concluidas, total);
        try {
          render(
            <BarraProgresso
              etapaAtual={etapaAtual}
              totalEtapas={total}
              porcentagem={porcentagem}
            />,
          );
          const barra = screen.getByRole('progressbar');
          const max = Number(barra.getAttribute('aria-valuemax'));
          const now = Number(barra.getAttribute('aria-valuenow'));
          expect(max).toBe(total);
          expect(now).toBe(etapaAtual);
          expect(Number.isInteger(now)).toBe(true);
          expect(now).toBeGreaterThanOrEqual(1);
          expect(now).toBeLessThanOrEqual(max);
          expect(porcentagem).toBe(Math.round((concluidas / total) * 100));
          expect(screen.getByText(`${porcentagem}%`)).toBeTruthy();
        } finally {
          cleanup();
        }
      }),
      { numRuns: 100 },
    );
  });
});
