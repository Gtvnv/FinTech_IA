import type { Diagnostico, ErroServicoIA, TipoErroServicoIA } from '../data/types';
import { parsearDiagnostico } from './geminiResponseParser';

/** Modelo usado quando `VITE_GEMINI_MODEL` está ausente ou vazio. */
export const MODELO_GEMINI_PADRAO = 'gemini-2.5-flash';

/** Mensagens fixas em português, distintas por tipo de erro e sem dados sensíveis. */
export const MENSAGENS_ERRO_SERVICO_IA: Record<TipoErroServicoIA, string> = {
  configuracao: 'A chave de API do serviço de IA não está configurada.',
  conexao: 'Não foi possível conectar ao serviço de IA. Verifique sua conexão com a internet.',
  'limite-uso':
    'O limite de uso do serviço de IA foi excedido. Aguarde um pouco e tente novamente.',
  'chave-invalida': 'A chave de API ou a requisição ao serviço de IA é inválida.',
  indisponibilidade: 'O serviço de IA está indisponível no momento. Tente novamente mais tarde.',
  'tempo-esgotado': 'O serviço de IA demorou demais para responder. Tente novamente.',
  'resposta-invalida':
    'Não foi possível interpretar a resposta do serviço de IA. Tente novamente em instantes.',
};

export function criarErroServicoIA(tipo: TipoErroServicoIA): ErroServicoIA {
  return { tipo, mensagem: MENSAGENS_ERRO_SERVICO_IA[tipo] };
}

/** Retorna o modelo informado quando não vazio; caso contrário, o modelo padrão. */
export function selecionarModelo(modelo: string | undefined | null): string {
  return typeof modelo === 'string' && modelo !== '' ? modelo : MODELO_GEMINI_PADRAO;
}

/** Timeout da requisição ao Gemini (Requirement 9.11). */
export const TIMEOUT_GEMINI_MS = 30_000;

const URL_BASE_GEMINI = 'https://generativelanguage.googleapis.com/v1beta/models';

export interface OpcoesGemini {
  /** Cancelamento externo (ex.: desmontagem da página). Não é tratado como timeout. */
  signal?: AbortSignal;
}

function lerVariavelAmbiente(
  nome: 'VITE_GEMINI_API_KEY' | 'VITE_GEMINI_MODEL',
): string | undefined {
  const env = import.meta.env as Record<string, unknown> | undefined;
  const valor = env?.[nome];
  return typeof valor === 'string' ? valor : undefined;
}

function criarErroCancelamento(signal: AbortSignal): unknown {
  return signal.reason ?? new DOMException('A operação foi cancelada.', 'AbortError');
}

/**
 * Envia o prompt ao endpoint `generateContent` e retorna o texto da primeira candidata.
 * A chave é enviada no cabeçalho `x-goog-api-key`, nunca na URL, e não aparece em erros.
 */
async function chamarGemini(
  prompt: string,
  respostaJson: boolean,
  opcoes?: OpcoesGemini,
): Promise<string> {
  const chave = lerVariavelAmbiente('VITE_GEMINI_API_KEY');
  if (chave === undefined || chave.trim() === '') throw criarErroServicoIA('configuracao');

  const externo = opcoes?.signal;
  if (externo?.aborted) throw criarErroCancelamento(externo);

  const modelo = selecionarModelo(lerVariavelAmbiente('VITE_GEMINI_MODEL'));
  const url = `${URL_BASE_GEMINI}/${encodeURIComponent(modelo)}:generateContent`;

  const controlador = new AbortController();
  let tempoEsgotado = false;
  const temporizador = setTimeout(() => {
    tempoEsgotado = true;
    controlador.abort();
  }, TIMEOUT_GEMINI_MS);
  const aoCancelarExterno = () => controlador.abort();
  externo?.addEventListener('abort', aoCancelarExterno, { once: true });

  const body: Record<string, unknown> = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
  };
  if (respostaJson) body.generationConfig = { responseMimeType: 'application/json' };

  try {
    let resposta: Response;
    let texto: string;
    try {
      resposta = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave },
        body: JSON.stringify(body),
        signal: controlador.signal,
      });
      if (resposta.ok) texto = await resposta.text();
      else texto = '';
    } catch {
      if (tempoEsgotado) throw criarErroServicoIA('tempo-esgotado');
      if (externo?.aborted) throw criarErroCancelamento(externo);
      throw criarErroServicoIA('conexao');
    }

    if (resposta.status < 200 || resposta.status > 299) throw mapearStatusParaErro(resposta.status);
    return extrairTexto(texto);
  } finally {
    clearTimeout(temporizador);
    externo?.removeEventListener('abort', aoCancelarExterno);
  }
}

/** Extrai o texto das `parts` da primeira candidata; `resposta-invalida` se ausente. */
function extrairTexto(corpo: string): string {
  let json: unknown;
  try {
    json = JSON.parse(corpo);
  } catch {
    throw criarErroServicoIA('resposta-invalida');
  }
  const candidatas = (json as { candidates?: unknown } | null)?.candidates;
  const partes = Array.isArray(candidatas)
    ? (candidatas[0] as { content?: { parts?: unknown } } | undefined)?.content?.parts
    : undefined;
  if (!Array.isArray(partes)) throw criarErroServicoIA('resposta-invalida');
  const texto = partes
    .map((parte) =>
      typeof (parte as { text?: unknown })?.text === 'string'
        ? (parte as { text: string }).text
        : '',
    )
    .join('');
  if (texto.trim() === '') throw criarErroServicoIA('resposta-invalida');
  return texto;
}

/** Gera o diagnóstico financeiro. Lança `ErroServicoIA` em falhas. */
export async function gerarDiagnostico(
  prompt: string,
  opcoes?: OpcoesGemini,
): Promise<Diagnostico> {
  const texto = await chamarGemini(prompt, true, opcoes);
  return parsearDiagnostico(texto);
}

/** Gera a resposta do chat em texto livre. Lança `ErroServicoIA` em falhas. */
export async function gerarRespostaChat(prompt: string, opcoes?: OpcoesGemini): Promise<string> {
  const texto = await chamarGemini(prompt, false, opcoes);
  return texto.trim();
}

/** Mapeia um status HTTP fora de 200–299 para o erro correspondente. */
export function mapearStatusParaErro(status: number): ErroServicoIA {
  if (status === 429) return criarErroServicoIA('limite-uso');
  if (status === 400 || status === 401 || status === 403)
    return criarErroServicoIA('chave-invalida');
  if (status >= 500 && status <= 599) return criarErroServicoIA('indisponibilidade');
  return criarErroServicoIA('resposta-invalida');
}
