import {
  DIAGNOSTICO_LISTA_MAXIMO,
  DIAGNOSTICO_LISTA_MINIMO,
  DIAGNOSTICO_RENDA_EXTRA_MINIMO,
} from '../data/limites';
import type { Diagnostico, ErroServicoIA } from '../data/types';
import { criarErroServicoIA } from './geminiService';

/** Cria o erro de resposta inválida sem expor conteúdo da resposta ou da requisição. */
export function criarErroRespostaInvalida(): ErroServicoIA {
  return criarErroServicoIA('resposta-invalida');
}

function ehTextoNaoVazio(valor: unknown): valor is string {
  return typeof valor === 'string' && valor.trim().length > 0;
}

function ehListaValida(valor: unknown, minimo: number): valor is string[] {
  return (
    Array.isArray(valor) &&
    valor.length >= minimo &&
    valor.length <= DIAGNOSTICO_LISTA_MAXIMO &&
    valor.every(ehTextoNaoVazio)
  );
}

/**
 * Valida um valor já desserializado e retorna um Diagnostico com exatamente os quatro campos,
 * ou `null` quando qualquer regra for violada (nunca um Diagnostico parcial).
 */
export function validarDiagnostico(valor: unknown): Diagnostico | null {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) return null;
  const { resumo, sugestoes, rendaExtra, planoAcao } = valor as Record<string, unknown>;

  if (!ehTextoNaoVazio(resumo)) return null;
  if (!ehListaValida(sugestoes, DIAGNOSTICO_LISTA_MINIMO)) return null;
  if (!ehListaValida(rendaExtra, DIAGNOSTICO_RENDA_EXTRA_MINIMO)) return null;
  if (!ehListaValida(planoAcao, DIAGNOSTICO_LISTA_MINIMO)) return null;

  return {
    resumo,
    sugestoes: [...sugestoes],
    rendaExtra: [...rendaExtra],
    planoAcao: [...planoAcao],
  };
}

/**
 * Converte o texto JSON do corpo da resposta em Diagnostico.
 * Lança `ErroServicoIA` do tipo `resposta-invalida` se o texto não for JSON ou violar o formato.
 */
export function parsearDiagnostico(corpo: string): Diagnostico {
  let json: unknown;
  try {
    json = JSON.parse(corpo);
  } catch {
    throw criarErroRespostaInvalida();
  }
  const diagnostico = validarDiagnostico(json);
  if (diagnostico === null) throw criarErroRespostaInvalida();
  return diagnostico;
}
