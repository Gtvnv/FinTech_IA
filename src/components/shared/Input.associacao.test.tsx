// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import fc from 'fast-check';
import { afterEach, describe, it, expect } from 'vitest';
import { Input } from './Input';

afterEach(cleanup);

const textoNaoVazio = fc.string({ minLength: 1, maxLength: 60 });
const idArb = fc.option(fc.stringMatching(/^[a-z][a-z0-9_-]{0,15}$/), { nil: undefined });

describe('Input - associação de rótulo e erro', () => {
  // Feature: planejai-educador-financeiro, Property 24: Associação de rótulo, erro e id no Input
  // **Validates: Requirements 4.4, 4.5**
  it('associa label/campo e, com erro, aria-invalid e aria-describedby', () => {
    fc.assert(
      fc.property(
        textoNaoVazio,
        fc.option(textoNaoVazio, { nil: undefined }),
        idArb,
        (label, error, id) => {
          const { container, unmount } = render(<Input label={label} error={error} id={id} />);
          try {
            const rotulo = container.querySelector('label') as HTMLLabelElement;
            const campo = container.querySelector('input') as HTMLInputElement;
            expect(rotulo.textContent).toBe(label);
            expect(campo.id).not.toBe('');
            expect(rotulo.htmlFor).toBe(campo.id);
            if (id !== undefined) expect(campo.id).toBe(id);

            if (error !== undefined) {
              expect(campo.getAttribute('aria-invalid')).toBe('true');
              const refId = campo.getAttribute('aria-describedby');
              expect(refId).toBeTruthy();
              const msg = container.ownerDocument.getElementById(refId as string);
              expect(msg).not.toBeNull();
              expect(msg!.textContent).toBe(error);
            } else {
              expect(campo.hasAttribute('aria-invalid')).toBe(false);
              expect(campo.hasAttribute('aria-describedby')).toBe(false);
            }
          } finally {
            unmount();
            cleanup();
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});
