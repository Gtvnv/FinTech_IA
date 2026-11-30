import { MASCARA_CENTAVOS_LIMITE_EXCLUSIVO } from '../data/limites';

const NAO_DIGITO = /\D/g;

/** Extrai apenas os dígitos `0-9` e os interpreta como centavos. Texto sem dígitos vale 0. */
export function digitosParaCentavos(digitos: string): number {
  const somenteDigitos = digitos.replace(NAO_DIGITO, '');
  if (somenteDigitos === '') return 0;
  return Number(somenteDigitos);
}

/** Formata um valor em reais como `R$ 1.234,56`. */
export function formatarBRL(valorEmReais: number): string {
  const centavosTotais = Math.round(Math.abs(valorEmReais) * 100);
  const reais = Math.floor(centavosTotais / 100);
  const centavos = centavosTotais % 100;
  const reaisComMilhar = String(reais).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `R$ ${reaisComMilhar},${String(centavos).padStart(2, '0')}`;
}

/** Converte texto formatado (ex.: `R$ 1.234,56`) em número com duas casas decimais. */
export function parsearBRL(textoFormatado: string): number {
  return digitosParaCentavos(textoFormatado) / 100;
}

/**
 * Aplica uma tecla ao valor exibido.
 * - Dígito: acrescenta aos centavos; rejeitado se o valor atingir o limite.
 * - `Backspace`: remove o último dígito; sem dígitos restantes, retorna `''`.
 * - Qualquer outra tecla: mantém o valor exibido.
 */
export function aplicarEntradaMascarada(valorAtualExibido: string, tecla: string): string {
  if (tecla === 'Backspace') {
    const digitos = valorAtualExibido.replace(NAO_DIGITO, '');
    const restantes = digitos.slice(0, -1);
    return restantes === '' ? '' : formatarBRL(digitosParaCentavos(restantes) / 100);
  }

  if (!/^\d$/.test(tecla)) return valorAtualExibido;

  const digitosAtuais = valorAtualExibido.replace(NAO_DIGITO, '');
  const centavos = digitosParaCentavos(digitosAtuais + tecla);
  if (centavos >= MASCARA_CENTAVOS_LIMITE_EXCLUSIVO) return valorAtualExibido;
  return formatarBRL(centavos / 100);
}
