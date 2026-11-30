import { act, cleanup, renderHook } from '@testing-library/react';
import fc from 'fast-check';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useFormularioSimulacao, type ValoresFormulario } from './useFormularioSimulacao';

const wrapper = ({ children }: { children: ReactNode }) => <MemoryRouter>{children}</MemoryRouter>;

const centavos = (min: number, max: number) =>
  fc.integer({ min, max }).map((c) => Number((c / 100).toFixed(2)));

const valoresValidos = fc.record({
  renda: centavos(1, 99_999_999_999),
  gastosFixos: centavos(0, 99_999_999_999),
  gastosVariaveis: centavos(0, 99_999_999_999),
  tipoObjetivo: fc.constantFrom('viagem', 'compra', 'outro') as fc.Arbitrary<
    ValoresFormulario['tipoObjetivo']
  >,
  descricaoObjetivo: fc.string({ minLength: 1, maxLength: 200 }),
  valorAlvo: centavos(1, 99_999_999_999),
  prazoMeses: fc.integer({ min: 1, max: 600 }),
});

describe('useFormularioSimulacao - navegação entre etapas', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  // Feature: planejai-educador-financeiro, Property 9: Navegação entre etapas preserva os valores preenchidos
  // **Validates: Requirements 5.4**
  it('avançar e depois voltar preserva todos os valores de todas as etapas', () => {
    fc.assert(
      fc.property(valoresValidos, (v) => {
        localStorage.clear();
        const { result, unmount } = renderHook(() => useFormularioSimulacao(), { wrapper });
        try {
          const esperado: ValoresFormulario = { ...v };

          act(() => {
            result.current.alterarCampo('renda', v.renda);
          });
          let ok = false;
          act(() => {
            ok = result.current.avancar();
          });
          expect(ok).toBe(true);
          expect(result.current.etapa).toBe(2);

          act(() => {
            result.current.alterarCampo('gastosFixos', v.gastosFixos);
            result.current.alterarCampo('gastosVariaveis', v.gastosVariaveis);
          });
          act(() => {
            ok = result.current.avancar();
          });
          expect(ok).toBe(true);
          expect(result.current.etapa).toBe(3);

          act(() => {
            result.current.alterarCampo('tipoObjetivo', v.tipoObjetivo);
            result.current.alterarCampo('descricaoObjetivo', v.descricaoObjetivo);
            result.current.alterarCampo('valorAlvo', v.valorAlvo);
            result.current.alterarCampo('prazoMeses', v.prazoMeses);
          });
          expect(result.current.valores).toEqual(esperado);

          // Volta até a etapa 1, verificando os valores a cada passo.
          act(() => result.current.voltar());
          expect(result.current.etapa).toBe(2);
          expect(result.current.valores).toEqual(esperado);
          act(() => result.current.voltar());
          expect(result.current.etapa).toBe(1);
          expect(result.current.valores).toEqual(esperado);

          // Avança novamente: valores continuam idênticos.
          act(() => {
            ok = result.current.avancar();
          });
          expect(ok).toBe(true);
          act(() => {
            ok = result.current.avancar();
          });
          expect(ok).toBe(true);
          expect(result.current.etapa).toBe(3);
          expect(result.current.valores).toEqual(esperado);
        } finally {
          unmount();
          localStorage.clear();
        }
      }),
      { numRuns: 100 },
    );
  });
});
