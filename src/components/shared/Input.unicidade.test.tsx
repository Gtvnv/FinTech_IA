import { cleanup, render } from '@testing-library/react';
import fc from 'fast-check';
import { afterEach, describe, it } from 'vitest';
import { Input } from './Input';

afterEach(cleanup);

describe('Input - unicidade de id', () => {
  // Feature: planejai-educador-financeiro, Property 25: Unicidade de id gerado para múltiplos Inputs
  it('gera ids distintos para N Inputs renderizados sem id', () => {
    // **Validates: Requirements 4.6**
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 50 }), (n) => {
        const { container, unmount } = render(
          <div>
            {Array.from({ length: n }, (_, i) => (
              <Input key={i} label={`Campo ${i}`} />
            ))}
          </div>,
        );
        const inputs = Array.from(container.querySelectorAll('input'));
        const ids = inputs.map((el) => el.id);
        const labels = Array.from(container.querySelectorAll('label'));
        const resultado =
          inputs.length === n &&
          ids.every((id) => id !== '') &&
          new Set(ids).size === n &&
          labels.every((l, i) => l.htmlFor === ids[i]);
        unmount();
        cleanup();
        return resultado;
      }),
      { numRuns: 100 },
    );
  });
});
