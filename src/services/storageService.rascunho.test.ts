// @vitest-environment jsdom
import fc from 'fast-check';
import { beforeEach, describe, expect, it } from 'vitest';
import type { SimulacaoEntrada } from '../data/types';
import { obterRascunho, salvarRascunho, type Rascunho } from './storageService';

const numero = fc
  .double({ min: 0, max: 1e9, noNaN: true, noDefaultInfinity: true })
  .map((n) => (n === 0 ? 0 : n)); // evita -0, que o JSON não preserva

const objetivo = fc.record({
  tipo: fc.constantFrom('viagem', 'compra', 'outro'),
  descricao: fc.string({ maxLength: 50 }),
  valorAlvo: numero,
  prazoMeses: fc.integer({ min: 1, max: 600 }),
});

const valoresParciais: fc.Arbitrary<Partial<SimulacaoEntrada>> = fc.record(
  {
    renda: numero,
    gastosFixos: numero,
    gastosVariaveis: numero,
    objetivo,
  },
  { requiredKeys: [] },
) as fc.Arbitrary<Partial<SimulacaoEntrada>>;

const rascunhoValido: fc.Arbitrary<Rascunho> = fc.record({
  etapa: fc.integer({ min: 1, max: 3 }),
  valores: valoresParciais,
});

describe('storageService - rascunho', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  // Feature: planejai-educador-financeiro, Property 12: Rascunho restaurado é idêntico ao rascunho salvo
  // **Validates: Requirements 5.14**
  it('Property 12: obterRascunho restaura valores e etapa idênticos aos salvos', () => {
    fc.assert(
      fc.property(rascunhoValido, (rascunho) => {
        localStorage.clear();
        const resultado = salvarRascunho(rascunho);
        expect(resultado.sucesso).toBe(true);
        // fast-check gera objetos com protótipo nulo; toStrictEqual compararia protótipos.
        expect(obterRascunho()).toEqual(rascunho);
      }),
      { numRuns: 100 },
    );
  });

  it('retorna null quando não há rascunho salvo', () => {
    expect(obterRascunho()).toBeNull();
  });
});
