import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { parsearDiagnostico, validarDiagnostico } from './geminiResponseParser';

const texto = fc.string({ minLength: 1, maxLength: 30 }).filter((s) => s.trim().length > 0);
const lista = (min: number, max: number) => fc.array(texto, { minLength: min, maxLength: max });

const diagnosticoValido = fc.record({
  resumo: texto,
  sugestoes: lista(1, 20),
  rendaExtra: lista(0, 20),
  planoAcao: lista(1, 20),
});

const camposLista = ['sugestoes', 'rendaExtra', 'planoAcao'] as const;
const todosCampos = ['resumo', ...camposLista] as const;

const naoString = fc.oneof(
  fc.integer(),
  fc.boolean(),
  fc.constant(null),
  fc.array(fc.string()),
  fc.object(),
);
const naoLista = fc.oneof(fc.string(), fc.integer(), fc.boolean(), fc.constant(null), fc.object());
const vazia = fc.constantFrom('', ' ', '   ', '\n\t');

/** Gera um corpo (texto) que viola o formato de alguma das cinco maneiras previstas. */
const corpoMalformado: fc.Arbitrary<string> = fc.oneof(
  // JSON inválido
  fc.string().filter((s) => {
    try {
      JSON.parse(s);
      return false;
    } catch {
      return true;
    }
  }),
  // JSON válido, mas não é objeto
  fc
    .oneof(fc.integer(), fc.string(), fc.boolean(), fc.constant(null), fc.array(diagnosticoValido))
    .map((v) => JSON.stringify(v)),
  // campo ausente
  fc.tuple(diagnosticoValido, fc.constantFrom(...todosCampos)).map(([d, campo]) => {
    const copia: Record<string, unknown> = { ...d };
    delete copia[campo];
    return JSON.stringify(copia);
  }),
  // tipo incorreto em resumo
  fc.tuple(diagnosticoValido, naoString).map(([d, v]) => JSON.stringify({ ...d, resumo: v })),
  // tipo incorreto em lista (não é lista)
  fc
    .tuple(diagnosticoValido, fc.constantFrom(...camposLista), naoLista)
    .map(([d, campo, v]) => JSON.stringify({ ...d, [campo]: v })),
  // item de lista com tipo incorreto
  fc
    .tuple(
      diagnosticoValido,
      fc.constantFrom(...camposLista),
      fc.oneof(fc.integer(), fc.boolean(), fc.constant(null), fc.object()),
    )
    .map(([d, campo, v]) => JSON.stringify({ ...d, [campo]: [...d[campo], v].slice(-20) })),
  // string vazia no resumo
  fc.tuple(diagnosticoValido, vazia).map(([d, v]) => JSON.stringify({ ...d, resumo: v })),
  // string vazia em item de lista
  fc
    .tuple(diagnosticoValido, fc.constantFrom(...camposLista), vazia)
    .map(([d, campo, v]) => JSON.stringify({ ...d, [campo]: [v, ...d[campo].slice(0, 19)] })),
  // lista vazia onde o mínimo é 1
  fc
    .tuple(diagnosticoValido, fc.constantFrom('sugestoes', 'planoAcao'))
    .map(([d, campo]) => JSON.stringify({ ...d, [campo]: [] })),
  // lista com mais de 20 itens
  fc
    .tuple(diagnosticoValido, fc.constantFrom(...camposLista), lista(21, 30))
    .map(([d, campo, l]) => JSON.stringify({ ...d, [campo]: l })),
);

describe('geminiResponseParser - corpo malformado', () => {
  // Feature: planejai-educador-financeiro, Property 20: Corpo de resposta malformado nunca produz Diagnostico parcial
  // **Validates: Requirements 9.5**
  it('sinaliza resposta-invalida e não retorna Diagnostico para qualquer corpo malformado', () => {
    fc.assert(
      fc.property(corpoMalformado, (corpo) => {
        let retorno: unknown;
        let erro: unknown;
        try {
          retorno = parsearDiagnostico(corpo);
        } catch (e) {
          erro = e;
        }
        expect(retorno).toBeUndefined();
        expect(erro).toMatchObject({ tipo: 'resposta-invalida' });

        const parcial = (() => {
          try {
            return validarDiagnostico(JSON.parse(corpo));
          } catch {
            return null;
          }
        })();
        expect(parcial).toBeNull();
      }),
      { numRuns: 200 },
    );
  });
});
