/** Converte uma data ISO 8601 em dd/mm/aaaa (fuso local). Retorna "" se a data for inválida. */
export function formatarData(iso: string): string {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return '';
  const dia = String(data.getDate()).padStart(2, '0');
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const ano = String(data.getFullYear()).padStart(4, '0');
  return `${dia}/${mes}/${ano}`;
}
