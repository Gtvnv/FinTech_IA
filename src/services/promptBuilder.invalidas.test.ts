import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { construirPromptDiagnostico, PromptBuilderError } from './promptBuilder';

// Feature: planejai-educador-financeiro, Property 17: Entradas inválidas são sempre rejeitadas sem prompt parcial
// **Validates: Requirements 8.6**

interface Mutavel {
  [campo: string]: unknown;
  objetivo: Record<string, unknown>;
}

function base(): Mutavel {
  return {
    renda: 5000,
    gastosFixos: 2000,
    gastosVariaveis: 1000,
    objetivo: { tipo: 'viagem', descricao: 'Viagem', valorAlvo: 6000, prazoMeses: 12 },
  };
}

const naoFinito = fc.constantFrom(NaN, Infinity, -Infinity);
const negativo = fc.double({ max: -0.01, noNaN: true, noDefaultInfinity: true });
const naoPositivo = fc.double({ max: 0, noNaN: true, noDefaultInfinity: true });
const prazoInvalido = fc.oneof(
  fc.integer({ max: 0 }),
  fc.double({ min: 0.01, max: 1000, noNaN: true }).filter((n) => !Number.isInteger(n)),
  naoFinito,
);

interface Caso {
  campo: string;
  aplicar: (s: Mutavel) => void;
}

const casos: fc.Arbitrary<Caso> = fc.oneof(
  // campo ausente
  fc
    .constantFrom('renda', 'gastosFixos', 'gastosVariaveis', 'objetivo')
    .map((c): Caso => ({ campo: c, aplicar: (s) => delete s[c] })),
  fc
    .constantFrom('tipo', 'descricao', 'valorAlvo', 'prazoMeses')
    .map((c): Caso => ({ campo: `objetivo.${c}`, aplicar: (s) => delete s.objetivo[c] })),
  // não finito
  fc
    .tuple(fc.constantFrom('renda', 'gastosFixos', 'gastosVariaveis'), naoFinito)
    .map(([c, v]): Caso => ({ campo: c, aplicar: (s) => (s[c] = v) })),
  naoFinito.map((v): Caso => ({
    campo: 'objetivo.valorAlvo',
    aplicar: (s) => (s.objetivo.valorAlvo = v),
  })),
  // negativos
  fc
    .tuple(fc.constantFrom('renda', 'gastosFixos', 'gastosVariaveis'), negativo)
    .map(([c, v]): Caso => ({ campo: c, aplicar: (s) => (s[c] = v) })),
  // valor-alvo <= 0
  naoPositivo.map((v): Caso => ({
    campo: 'objetivo.valorAlvo',
    aplicar: (s) => (s.objetivo.valorAlvo = v),
  })),
  // prazo inválido
  prazoInvalido.map((v): Caso => ({
    campo: 'objetivo.prazoMeses',
    aplicar: (s) => (s.objetivo.prazoMeses = v),
  })),
);

describe('construirPromptDiagnostico - entradas inválidas (Property 17)', () => {
  it('lança PromptBuilderError identificando o campo e nunca retorna string', () => {
    fc.assert(
      fc.property(casos, ({ campo, aplicar }) => {
        const simulacao = base();
        aplicar(simulacao);
        let retorno: unknown;
        let erro: unknown;
        try {
          retorno = construirPromptDiagnostico(simulacao as never);
        } catch (e) {
          erro = e;
        }
        expect(retorno).toBeUndefined();
        expect(erro).toBeInstanceOf(PromptBuilderError);
        expect((erro as PromptBuilderError).campo).toBe(campo);
      }),
      { numRuns: 200 },
    );
  });

  it('rejeita entrada que não é objeto', () => {
    expect(() => construirPromptDiagnostico(null as never)).toThrow(PromptBuilderError);
  });
});
