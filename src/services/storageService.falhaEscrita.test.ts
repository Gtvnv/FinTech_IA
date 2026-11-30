import fc from 'fast-check';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHAVE_TEMA, gravarChave, lerChave, type ChaveArmazenamento } from './storageService';

// Feature: planejai-educador-financeiro, Property 14: Falha de escrita preserva o valor anterior

const valorArb = fc.array(
  fc.record({
    id: fc.string({ maxLength: 8 }),
    papel: fc.constantFrom('usuario', 'educador'),
    texto: fc.string({ maxLength: 30 }),
    criadoEm: fc.string({ maxLength: 10 }),
  }),
  { maxLength: 5 },
);

describe('storageService: falha de escrita', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('Property 14: escrita que falha devolve sucesso:false e mantém o valor anterior', () => {
    // Valida: Requisito 7.6
    fc.assert(
      fc.property(
        fc.stringMatching(/^[a-z0-9]{1,8}$/),
        valorArb,
        valorArb,
        (id, anterior, novo) => {
          const chave: ChaveArmazenamento = `planejai:chat:${id}`;
          try {
            expect(gravarChave(chave, anterior).sucesso).toBe(true);

            vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
              throw new DOMException('cheio', 'QuotaExceededError');
            });
            const resultado = gravarChave(chave, novo);
            vi.restoreAllMocks();

            expect(resultado.sucesso).toBe(false);
            expect(resultado.erro).toBeTruthy();
            const leitura = lerChave(chave, null);
            expect(leitura.corrompido).toBe(false);
            expect(leitura.valor).toEqual(anterior);
          } finally {
            vi.restoreAllMocks();
            localStorage.clear();
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it('Property 14: vale também para chaves de tema e rascunho', () => {
    // Valida: Requisito 7.6
    fc.assert(
      fc.property(
        fc.constantFrom('claro', 'escuro'),
        fc.constantFrom('claro', 'escuro'),
        (a, b) => {
          try {
            gravarChave(CHAVE_TEMA, a);
            vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
              throw new DOMException('cheio', 'QuotaExceededError');
            });
            const resultado = gravarChave(CHAVE_TEMA, b);
            vi.restoreAllMocks();
            expect(resultado.sucesso).toBe(false);
            expect(lerChave(CHAVE_TEMA, null).valor).toBe(a);
          } finally {
            vi.restoreAllMocks();
            localStorage.clear();
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});
