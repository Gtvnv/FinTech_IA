import fc from 'fast-check';
import { describe, it, expect } from 'vitest';

import type { Diagnostico, MensagemChat, SimulacaoEntrada } from '../data/types';
import { construirPromptChat } from './promptBuilder';

const simulacao: SimulacaoEntrada = {
  renda: 5000,
  gastosFixos: 2000,
  gastosVariaveis: 1000,
  objetivo: { tipo: 'viagem', descricao: 'Viagem', valorAlvo: 6000, prazoMeses: 12 },
};

const diagnostico: Diagnostico = {
  resumo: 'Resumo',
  sugestoes: ['Sugestão'],
  rendaExtra: ['Renda'],
  planoAcao: ['Passo'],
};

const marcador = (i: number) => `<<MSG-${String(i).padStart(4, '0')}>>`;

describe('construirPromptChat - seleção de mensagens do histórico', () => {
  // Feature: planejai-educador-financeiro, Property 29: o prompt do chat inclui exatamente as últimas min(10, n) mensagens, em ordem cronológica
  // **Validates: Requirements 14.3**
  it('inclui exatamente as últimas min(10, n) mensagens na ordem cronológica', () => {
    fc.assert(
      fc.property(
        fc.array(fc.constantFrom('usuario' as const, 'educador' as const), {
          minLength: 0,
          maxLength: 100,
        }),
        (papeis) => {
          const historico: MensagemChat[] = papeis.map((papel, i) => ({
            id: `id-${i}`,
            papel,
            texto: `texto ${marcador(i)} fim`,
            criadoEm: '2024-01-01T00:00:00.000Z',
          }));
          const n = historico.length;
          const k = Math.min(10, n);

          const prompt = construirPromptChat(simulacao, diagnostico, historico, 'Pergunta final?');

          const incluidos: number[] = [];
          for (let i = 0; i < n; i++) {
            if (prompt.includes(marcador(i))) incluidos.push(i);
          }

          const esperados = Array.from({ length: k }, (_, j) => n - k + j);
          expect(incluidos).toEqual(esperados);

          const posicoes = esperados.map((i) => prompt.indexOf(marcador(i)));
          expect(posicoes).toEqual([...posicoes].sort((a, b) => a - b));
        },
      ),
      { numRuns: 100 },
    );
  });
});
