import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { mapearStatusParaErro } from './geminiService';

// Feature: planejai-educador-financeiro, Property 21: Mapeamento de status HTTP para tipo de erro
// **Validates: Requirements 9.7, 9.8, 9.9, 9.10, 9.12**
describe('Property 21: mapeamento de status HTTP para tipo de erro', () => {
  const statusQualquer = fc.integer({ min: 100, max: 699 });

  it("classifica como 'limite-uso' sse status é 429", () => {
    fc.assert(
      fc.property(
        statusQualquer,
        (s) => (mapearStatusParaErro(s).tipo === 'limite-uso') === (s === 429),
      ),
      { numRuns: 200 },
    );
  });

  it("classifica como 'chave-invalida' sse status é 400, 401 ou 403", () => {
    fc.assert(
      fc.property(
        statusQualquer,
        (s) =>
          (mapearStatusParaErro(s).tipo === 'chave-invalida') ===
          (s === 400 || s === 401 || s === 403),
      ),
      { numRuns: 200 },
    );
  });

  it("classifica como 'indisponibilidade' sse status está em 500–599", () => {
    fc.assert(
      fc.property(
        statusQualquer,
        (s) => (mapearStatusParaErro(s).tipo === 'indisponibilidade') === (s >= 500 && s <= 599),
      ),
      { numRuns: 200 },
    );
  });

  it("classifica como 'resposta-invalida' qualquer outro status fora de 200–299", () => {
    const outros = fc
      .integer({ min: 100, max: 699 })
      .filter(
        (s) =>
          !(s >= 200 && s <= 299) &&
          s !== 429 &&
          ![400, 401, 403].includes(s) &&
          !(s >= 500 && s <= 599),
      );
    fc.assert(
      fc.property(outros, (s) => {
        const erro = mapearStatusParaErro(s);
        expect(erro.tipo).toBe('resposta-invalida');
        expect(erro.mensagem.length).toBeGreaterThan(0);
      }),
      { numRuns: 200 },
    );
  });
});
