import fc from 'fast-check';
import { beforeEach, describe, expect, it } from 'vitest';
import type { MensagemChat } from '../data/types';
import { obterHistoricoChat, removerHistoricoChat, salvarHistoricoChat } from './storageService';

const mensagemArb: fc.Arbitrary<MensagemChat> = fc.record({
  id: fc.string({ unit: 'binary' }),
  papel: fc.constantFrom('usuario' as const, 'educador' as const),
  texto: fc.string({ unit: 'binary', maxLength: 600 }),
  criadoEm: fc
    .date({
      min: new Date('2000-01-01T00:00:00.000Z'),
      max: new Date('2100-01-01T00:00:00.000Z'),
      noInvalidDate: true,
    })
    .map((d) => d.toISOString()),
});

const historicoArb = fc.array(mensagemArb, { minLength: 0, maxLength: 60 });

describe('storageService - histórico de chat', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  // Feature: planejai-educador-financeiro, Property 30: Round-trip de persistência do histórico de chat
  it('salvarHistoricoChat seguido de obterHistoricoChat devolve a mesma lista, campos e ordem', () => {
    // **Validates: Requirements 14.5, 14.6, 14.15**
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 40 }),
        historicoArb,
        (simulacaoId, historico) => {
          localStorage.clear();

          expect(salvarHistoricoChat(simulacaoId, historico).sucesso).toBe(true);

          expect(obterHistoricoChat(simulacaoId)).toEqual(historico);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('removerHistoricoChat deixa o histórico vazio', () => {
    const msg: MensagemChat = {
      id: '1',
      papel: 'usuario',
      texto: 'oi',
      criadoEm: '2024-01-01T00:00:00.000Z',
    };
    salvarHistoricoChat('sim', [msg]);
    expect(removerHistoricoChat('sim').sucesso).toBe(true);
    expect(obterHistoricoChat('sim')).toEqual([]);
  });
});
