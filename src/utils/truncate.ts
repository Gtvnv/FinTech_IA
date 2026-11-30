export const LIMITE_TRUNCAMENTO = 100;
export const INDICADOR_TRUNCAMENTO = '…';

/** Trunca em `limite` caracteres acrescentando "…". Textos com até `limite` retornam iguais. */
export function truncar(texto: string, limite: number = LIMITE_TRUNCAMENTO): string {
  const caracteres = Array.from(texto);
  if (caracteres.length <= limite) return texto;
  return `${caracteres.slice(0, limite).join('')}${INDICADOR_TRUNCAMENTO}`;
}
