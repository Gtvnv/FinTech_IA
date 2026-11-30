import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { SimulacaoEntrada } from '../data/types';
import { construirPromptDiagnostico } from './promptBuilder';

const SECOES = [
  '## PAPEL',
  '## CONTEXTO DA PESSOA USUÁRIA',
  '## TAREFA',
  '## FORMATO DE SAÍDA',
] as const;

const FORMATO_BRL = '-?R\\$ \\d{1,3}(?:\\.\\d{3})*,\\d{2}';

const centavosArb = fc.integer({ min: 0, max: 100_000_000 });

const simulacaoArb: fc.Arbitrary<SimulacaoEntrada> = fc.record({
  renda: centavosArb.map((c) => c / 100),
  gastosFixos: centavosArb.map((c) => c / 100),
  gastosVariaveis: centavosArb.map((c) => c / 100),
  objetivo: fc.record({
    tipo: fc.constantFrom('viagem' as const, 'compra' as const, 'outro' as const),
    descricao: fc.stringMatching(/^[A-Za-z0-9 ]{0,40}$/),
    valorAlvo: fc.integer({ min: 1, max: 100_000_000 }).map((c) => c / 100),
    prazoMeses: fc.integer({ min: 1, max: 600 }),
  }),
});

/** Converte "-R$ 1.234,56" / "R$ 1.234,56" em número assinado. */
function parsearComSinal(texto: string): number {
  const negativo = texto.startsWith('-');
  const valor = Number(texto.replace(/[^\d,]/g, '').replace(',', '.'));
  return negativo ? -valor : valor;
}

function extrairLinha(prompt: string, prefixo: string): string {
  const linha = prompt.split('\n').find((l) => l.startsWith(prefixo));
  expect(linha).toBeDefined();
  return (linha as string).slice(prefixo.length);
}

describe('construirPromptDiagnostico - estrutura e cálculos', () => {
  // Feature: planejai-educador-financeiro, Property 16: Estrutura e cálculos do prompt de diagnóstico
  // **Validates: Requirements 8.1, 8.2, 8.3**
  it('contém as quatro seções em ordem, saldo e valor mensal em BRL, com sinal negativo sse saldo < 0', () => {
    fc.assert(
      fc.property(simulacaoArb, (simulacao) => {
        const prompt = construirPromptDiagnostico(simulacao);

        const posicoes = SECOES.map((s) => prompt.indexOf(s));
        posicoes.forEach((p) => expect(p).toBeGreaterThanOrEqual(0));
        for (let i = 1; i < posicoes.length; i++) {
          expect(posicoes[i]).toBeGreaterThan(posicoes[i - 1]);
        }

        const saldoExato = simulacao.renda - simulacao.gastosFixos - simulacao.gastosVariaveis;
        const textoSaldo = extrairLinha(
          prompt,
          '- Saldo mensal (renda menos gastos fixos e variáveis): ',
        );
        expect(textoSaldo).toMatch(new RegExp(`^${FORMATO_BRL}$`));
        expect(Math.abs(parsearComSinal(textoSaldo) - saldoExato)).toBeLessThanOrEqual(0.0051);

        const saldoCentavos = Math.round(saldoExato * 100);
        expect(textoSaldo.startsWith('-')).toBe(saldoCentavos < 0);

        const textoMensal = extrairLinha(
          prompt,
          '- Valor mensal necessário para atingir o objetivo: ',
        );
        expect(textoMensal).toMatch(new RegExp(`^R\\$ \\d{1,3}(?:\\.\\d{3})*,\\d{2}$`));
        const mensalExato = simulacao.objetivo.valorAlvo / simulacao.objetivo.prazoMeses;
        expect(Math.abs(parsearComSinal(textoMensal) - mensalExato)).toBeLessThanOrEqual(0.0051);
      }),
      { numRuns: 100 },
    );
  });
});
