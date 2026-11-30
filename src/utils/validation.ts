import {
  CASAS_DECIMAIS_MAXIMAS,
  DESCRICAO_TAMANHO_MAXIMO,
  DESCRICAO_TAMANHO_MINIMO,
  GASTO_MAXIMO,
  GASTO_MINIMO,
  PRAZO_MESES_MAXIMO,
  PERGUNTA_CHAT_TAMANHO_MAXIMO,
  PERGUNTA_CHAT_TAMANHO_MINIMO,
  PRAZO_MESES_MINIMO,
  RENDA_MAXIMA,
  RENDA_MINIMA_EXCLUSIVA,
  VALOR_ALVO_MAXIMO,
  VALOR_ALVO_MINIMO_EXCLUSIVO,
} from '../data/limites';

export interface ResultadoValidacao {
  valido: boolean;
  erro?: string;
}

const VALIDO: ResultadoValidacao = { valido: true };

function invalido(erro: string): ResultadoValidacao {
  return { valido: false, erro };
}

/** Indica se o número tem no máximo `CASAS_DECIMAIS_MAXIMAS` casas decimais. */
function temNoMaximoCasasDecimais(valor: number): boolean {
  const fator = 10 ** CASAS_DECIMAIS_MAXIMAS;
  return Math.round(valor * fator) / fator === valor;
}

function ehNumeroFinito(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor);
}

function formatarLimite(valor: number): string {
  return valor.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function validarRenda(valor: number): ResultadoValidacao {
  if (!ehNumeroFinito(valor) || valor <= RENDA_MINIMA_EXCLUSIVA) {
    return invalido('Informe uma renda mensal maior que zero.');
  }
  if (valor > RENDA_MAXIMA) {
    return invalido(`A renda mensal deve ser de no máximo R$ ${formatarLimite(RENDA_MAXIMA)}.`);
  }
  if (!temNoMaximoCasasDecimais(valor)) {
    return invalido('A renda mensal deve ter no máximo 2 casas decimais.');
  }
  return VALIDO;
}

export function validarGasto(valor: number): ResultadoValidacao {
  if (!ehNumeroFinito(valor) || valor < GASTO_MINIMO) {
    return invalido('Informe um gasto maior ou igual a zero.');
  }
  if (valor > GASTO_MAXIMO) {
    return invalido(`O gasto deve ser de no máximo R$ ${formatarLimite(GASTO_MAXIMO)}.`);
  }
  if (!temNoMaximoCasasDecimais(valor)) {
    return invalido('O gasto deve ter no máximo 2 casas decimais.');
  }
  return VALIDO;
}

export function validarDescricaoObjetivo(texto: string): ResultadoValidacao {
  const tamanho = typeof texto === 'string' ? texto.length : 0;
  if (tamanho < DESCRICAO_TAMANHO_MINIMO) {
    return invalido('Descreva o seu objetivo.');
  }
  if (tamanho > DESCRICAO_TAMANHO_MAXIMO) {
    return invalido(`A descrição deve ter no máximo ${DESCRICAO_TAMANHO_MAXIMO} caracteres.`);
  }
  return VALIDO;
}

export function validarValorAlvo(valor: number): ResultadoValidacao {
  if (!ehNumeroFinito(valor) || valor <= VALOR_ALVO_MINIMO_EXCLUSIVO) {
    return invalido('Informe um valor-alvo maior que zero.');
  }
  if (valor > VALOR_ALVO_MAXIMO) {
    return invalido(`O valor-alvo deve ser de no máximo R$ ${formatarLimite(VALOR_ALVO_MAXIMO)}.`);
  }
  if (!temNoMaximoCasasDecimais(valor)) {
    return invalido('O valor-alvo deve ter no máximo 2 casas decimais.');
  }
  return VALIDO;
}

export function validarPrazoMeses(valor: number): ResultadoValidacao {
  if (
    !ehNumeroFinito(valor) ||
    !Number.isInteger(valor) ||
    valor < PRAZO_MESES_MINIMO ||
    valor > PRAZO_MESES_MAXIMO
  ) {
    return invalido(
      `Informe um prazo em meses, inteiro, entre ${PRAZO_MESES_MINIMO} e ${PRAZO_MESES_MAXIMO}.`,
    );
  }
  return VALIDO;
}

/** Valida a pergunta do chat: de 1 a 500 caracteres após remover espaços nas extremidades. */
export function validarPerguntaChat(texto: string): ResultadoValidacao {
  const tamanho = typeof texto === 'string' ? texto.trim().length : 0;
  if (tamanho < PERGUNTA_CHAT_TAMANHO_MINIMO) {
    return invalido('Digite uma pergunta antes de enviar.');
  }
  if (tamanho > PERGUNTA_CHAT_TAMANHO_MAXIMO) {
    return invalido(`A pergunta deve ter no máximo ${PERGUNTA_CHAT_TAMANHO_MAXIMO} caracteres.`);
  }
  return VALIDO;
}
