import { MENSAGENS_CHAT_NO_PROMPT } from '../data/limites';
import type { Diagnostico, MensagemChat, SimulacaoEntrada } from '../data/types';
import { formatarBRL } from '../utils/currencyMask';

/** Erro lançado quando a entrada do Construtor_Prompt é inválida. `campo` identifica o campo inválido. */
export class PromptBuilderError extends Error {
  readonly campo: string;

  constructor(campo: string) {
    super(`Campo inválido para construção do prompt: ${campo}`);
    this.name = 'PromptBuilderError';
    this.campo = campo;
  }
}

function ehObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null;
}

function ehNumeroFinito(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor);
}

function validarSimulacaoEntrada(simulacao: unknown): asserts simulacao is SimulacaoEntrada {
  if (!ehObjeto(simulacao)) throw new PromptBuilderError('simulacao');

  if (!ehNumeroFinito(simulacao.renda) || simulacao.renda < 0)
    throw new PromptBuilderError('renda');
  if (!ehNumeroFinito(simulacao.gastosFixos) || simulacao.gastosFixos < 0) {
    throw new PromptBuilderError('gastosFixos');
  }
  if (!ehNumeroFinito(simulacao.gastosVariaveis) || simulacao.gastosVariaveis < 0) {
    throw new PromptBuilderError('gastosVariaveis');
  }

  const objetivo = simulacao.objetivo;
  if (!ehObjeto(objetivo)) throw new PromptBuilderError('objetivo');
  if (typeof objetivo.tipo !== 'string') throw new PromptBuilderError('objetivo.tipo');
  if (typeof objetivo.descricao !== 'string') throw new PromptBuilderError('objetivo.descricao');
  if (!ehNumeroFinito(objetivo.valorAlvo) || objetivo.valorAlvo <= 0) {
    throw new PromptBuilderError('objetivo.valorAlvo');
  }
  if (
    !ehNumeroFinito(objetivo.prazoMeses) ||
    !Number.isInteger(objetivo.prazoMeses) ||
    objetivo.prazoMeses < 1
  ) {
    throw new PromptBuilderError('objetivo.prazoMeses');
  }
}

function validarDiagnostico(diagnostico: unknown): asserts diagnostico is Diagnostico {
  if (!ehObjeto(diagnostico)) throw new PromptBuilderError('diagnostico');
  if (typeof diagnostico.resumo !== 'string') throw new PromptBuilderError('diagnostico.resumo');
  for (const campo of ['sugestoes', 'rendaExtra', 'planoAcao'] as const) {
    const lista = diagnostico[campo];
    if (!Array.isArray(lista) || !lista.every((item) => typeof item === 'string')) {
      throw new PromptBuilderError(`diagnostico.${campo}`);
    }
  }
}

function validarHistorico(historico: unknown): asserts historico is MensagemChat[] {
  if (!Array.isArray(historico)) throw new PromptBuilderError('historico');
  historico.forEach((mensagem: unknown, indice) => {
    if (
      !ehObjeto(mensagem) ||
      (mensagem.papel !== 'usuario' && mensagem.papel !== 'educador') ||
      typeof mensagem.texto !== 'string'
    ) {
      throw new PromptBuilderError(`historico[${indice}]`);
    }
  });
}

/** Valor em BRL; usa sinal negativo textual quando o valor arredondado a centavos é negativo. */
function formatarComSinal(valorEmReais: number): string {
  const centavos = Math.round(valorEmReais * 100);
  const texto = formatarBRL(centavos / 100);
  return centavos < 0 ? `-${texto}` : texto;
}

function listarItens(itens: string[]): string {
  return itens.map((item) => `- ${item}`).join('\n');
}

/** Monta o prompt de diagnóstico com quatro seções fixas. Função pura e determinística. */
export function construirPromptDiagnostico(simulacao: SimulacaoEntrada): string {
  validarSimulacaoEntrada(simulacao);

  const { renda, gastosFixos, gastosVariaveis, objetivo } = simulacao;
  const saldoMensal = renda - gastosFixos - gastosVariaveis;
  const valorMensalNecessario = objetivo.valorAlvo / objetivo.prazoMeses;

  return [
    '## PAPEL',
    'Você é um Educador Financeiro brasileiro, didático, empático e imparcial. Seu objetivo é educar a pessoa usuária sobre organização financeira e planejamento de objetivos.',
    '',
    '## CONTEXTO DA PESSOA USUÁRIA',
    `- Renda mensal: ${formatarBRL(renda)}`,
    `- Gastos fixos mensais: ${formatarBRL(gastosFixos)}`,
    `- Gastos variáveis mensais: ${formatarBRL(gastosVariaveis)}`,
    `- Saldo mensal (renda menos gastos fixos e variáveis): ${formatarComSinal(saldoMensal)}`,
    `- Objetivo: ${objetivo.descricao} (tipo: ${objetivo.tipo})`,
    `- Valor-alvo do objetivo: ${formatarBRL(objetivo.valorAlvo)}`,
    `- Prazo: ${objetivo.prazoMeses} meses`,
    `- Valor mensal necessário para atingir o objetivo: ${formatarBRL(valorMensalNecessario)}`,
    '',
    '## TAREFA',
    'Analise a situação financeira acima e avalie se o objetivo é viável no prazo informado. Faça um resumo do diagnóstico, apresente sugestões práticas de economia e organização, ideias de renda extra e um plano de ação com passos concretos. Mantenha caráter educativo.',
    'Não recomende produtos de investimento específicos, como nomes de ativos, fundos, corretoras ou instituições financeiras.',
    '',
    '## FORMATO DE SAÍDA',
    'Responda em português do Brasil, exclusivamente em JSON válido, sem nenhum texto fora do JSON. O JSON deve conter exatamente os campos:',
    '- "resumo": texto (string) com o resumo do diagnóstico;',
    '- "sugestoes": lista de textos (strings) com sugestões práticas;',
    '- "rendaExtra": lista de textos (strings) com ideias de renda extra;',
    '- "planoAcao": lista de textos (strings) com os passos do plano de ação.',
  ].join('\n');
}

/** Monta o prompt do chat com contexto, diagnóstico, até as 10 mensagens mais recentes e a pergunta. */
export function construirPromptChat(
  simulacao: SimulacaoEntrada,
  diagnostico: Diagnostico,
  historico: MensagemChat[],
  pergunta: string,
): string {
  const contexto = construirPromptDiagnostico(simulacao);
  validarDiagnostico(diagnostico);
  validarHistorico(historico);
  if (typeof pergunta !== 'string') throw new PromptBuilderError('pergunta');

  const recentes = historico.slice(-MENSAGENS_CHAT_NO_PROMPT);
  const linhasHistorico =
    recentes.length === 0
      ? ['(sem mensagens anteriores)']
      : recentes.map((m) => `${m.papel === 'usuario' ? 'Pessoa usuária' : 'Educador'}: ${m.texto}`);

  return [
    contexto,
    '',
    '## DIAGNÓSTICO JÁ ENTREGUE',
    `Resumo: ${diagnostico.resumo}`,
    'Sugestões:',
    listarItens(diagnostico.sugestoes),
    'Renda extra:',
    listarItens(diagnostico.rendaExtra),
    'Plano de ação:',
    listarItens(diagnostico.planoAcao),
    '',
    '## HISTÓRICO DA CONVERSA',
    ...linhasHistorico,
    '',
    '## INSTRUÇÕES DO CHAT',
    'Agora você está em uma conversa de acompanhamento. Responda à pergunta abaixo em português do Brasil, em texto simples (não use JSON), de forma educativa e objetiva, com base nos dados e no diagnóstico acima. Não recomende produtos de investimento específicos, como nomes de ativos, fundos, corretoras ou instituições financeiras.',
    '',
    '## PERGUNTA',
    pergunta,
  ].join('\n');
}
