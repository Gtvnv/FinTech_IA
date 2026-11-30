import { SIMULACOES_MAXIMO, TOTAL_ETAPAS_FORMULARIO } from '../data/limites';
import type { Diagnostico, MensagemChat, Simulacao, SimulacaoEntrada } from '../data/types';

/** Camada única de acesso ao localStorage. Toda chave usa o prefixo `planejai:`. */

export const PREFIXO_CHAVE = 'planejai:';

export const CHAVE_SIMULACOES = 'planejai:simulacoes';
export const CHAVE_RASCUNHO = 'planejai:rascunho';
export const CHAVE_TEMA = 'planejai:tema';
const PREFIXO_CHAVE_CHAT = 'planejai:chat:';

export type ChaveArmazenamento =
  'planejai:simulacoes' | 'planejai:rascunho' | 'planejai:tema' | `planejai:chat:${string}`;

export type Tema = 'claro' | 'escuro';

export interface Rascunho {
  etapa: number;
  valores: Partial<SimulacaoEntrada>;
}

export interface ResultadoLeitura<T> {
  valor: T;
  corrompido: boolean;
}

export interface ResultadoOperacao {
  sucesso: boolean;
  erro?: string;
}

const ERRO_INDISPONIVEL = 'Armazenamento local indisponível.';
const ERRO_COTA = 'Espaço de armazenamento local esgotado.';
const ERRO_GRAVACAO = 'Não foi possível gravar os dados no armazenamento local.';
const ERRO_REMOCAO = 'Não foi possível remover os dados do armazenamento local.';

// ---------------------------------------------------------------------------
// Type guards
// ---------------------------------------------------------------------------

function ehObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function ehNumeroFinito(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor);
}

function ehListaDeStrings(valor: unknown): valor is string[] {
  return Array.isArray(valor) && valor.every((item) => typeof item === 'string');
}

function ehDiagnostico(valor: unknown): valor is Diagnostico {
  return (
    ehObjeto(valor) &&
    typeof valor.resumo === 'string' &&
    ehListaDeStrings(valor.sugestoes) &&
    ehListaDeStrings(valor.rendaExtra) &&
    ehListaDeStrings(valor.planoAcao)
  );
}

function ehObjetivoValido(valor: unknown): valor is Simulacao['objetivo'] {
  return (
    ehObjeto(valor) &&
    (valor.tipo === 'viagem' || valor.tipo === 'compra' || valor.tipo === 'outro') &&
    typeof valor.descricao === 'string' &&
    ehNumeroFinito(valor.valorAlvo) &&
    ehNumeroFinito(valor.prazoMeses)
  );
}

function ehSimulacao(valor: unknown): valor is Simulacao {
  return (
    ehObjeto(valor) &&
    typeof valor.id === 'string' &&
    typeof valor.criadoEm === 'string' &&
    ehNumeroFinito(valor.renda) &&
    ehNumeroFinito(valor.gastosFixos) &&
    ehNumeroFinito(valor.gastosVariaveis) &&
    ehObjetivoValido(valor.objetivo) &&
    (valor.diagnostico === undefined || ehDiagnostico(valor.diagnostico))
  );
}

function ehListaDeSimulacoes(valor: unknown): valor is Simulacao[] {
  return Array.isArray(valor) && valor.every(ehSimulacao);
}

function ehRascunho(valor: unknown): valor is Rascunho {
  return (
    ehObjeto(valor) &&
    typeof valor.etapa === 'number' &&
    Number.isInteger(valor.etapa) &&
    valor.etapa >= 1 &&
    valor.etapa <= TOTAL_ETAPAS_FORMULARIO &&
    ehObjeto(valor.valores)
  );
}

function ehTema(valor: unknown): valor is Tema {
  return valor === 'claro' || valor === 'escuro';
}

function ehMensagemChat(valor: unknown): valor is MensagemChat {
  return (
    ehObjeto(valor) &&
    typeof valor.id === 'string' &&
    (valor.papel === 'usuario' || valor.papel === 'educador') &&
    typeof valor.texto === 'string' &&
    typeof valor.criadoEm === 'string'
  );
}

function ehHistoricoChat(valor: unknown): valor is MensagemChat[] {
  return Array.isArray(valor) && valor.every(ehMensagemChat);
}

function obterTypeGuard(chave: ChaveArmazenamento): (valor: unknown) => boolean {
  if (chave === CHAVE_SIMULACOES) return ehListaDeSimulacoes;
  if (chave === CHAVE_RASCUNHO) return ehRascunho;
  if (chave === CHAVE_TEMA) return ehTema;
  return ehHistoricoChat;
}

// ---------------------------------------------------------------------------
// Acesso de baixo nível
// ---------------------------------------------------------------------------

function obterStorage(): Storage | null {
  try {
    return typeof globalThis.localStorage === 'undefined' ? null : globalThis.localStorage;
  } catch {
    return null;
  }
}

function ehErroDeCota(erro: unknown): boolean {
  if (typeof DOMException !== 'undefined' && erro instanceof DOMException) {
    return (
      erro.name === 'QuotaExceededError' ||
      erro.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      erro.code === 22 ||
      erro.code === 1014
    );
  }
  return ehObjeto(erro) && erro.name === 'QuotaExceededError';
}

function lerBruto(chave: ChaveArmazenamento): string | null {
  try {
    return obterStorage()?.getItem(chave) ?? null;
  } catch {
    return null;
  }
}

function gravarBruto(chave: ChaveArmazenamento, texto: string): ResultadoOperacao {
  const storage = obterStorage();
  if (storage === null) return { sucesso: false, erro: ERRO_INDISPONIVEL };
  try {
    storage.setItem(chave, texto);
    return { sucesso: true };
  } catch (erro) {
    return { sucesso: false, erro: ehErroDeCota(erro) ? ERRO_COTA : ERRO_GRAVACAO };
  }
}

// ---------------------------------------------------------------------------
// API genérica por chave
// ---------------------------------------------------------------------------

/**
 * Lê e valida o valor de uma chave. Chave ausente retorna o padrão sem marcar corrupção.
 * Conteúdo inválido retorna o padrão com `corrompido: true`, sem tocar em outras chaves.
 */
export function lerChave<T>(chave: ChaveArmazenamento, valorPadrao: T): ResultadoLeitura<T> {
  const storage = obterStorage();
  if (storage === null) return { valor: valorPadrao, corrompido: false };

  let bruto: string | null;
  try {
    bruto = storage.getItem(chave);
  } catch {
    return { valor: valorPadrao, corrompido: false };
  }
  if (bruto === null) return { valor: valorPadrao, corrompido: false };

  try {
    const analisado: unknown = JSON.parse(bruto);
    if (obterTypeGuard(chave)(analisado)) {
      return { valor: analisado as T, corrompido: false };
    }
  } catch {
    // JSON inválido: tratado como corrompido abaixo.
  }
  return { valor: valorPadrao, corrompido: true };
}

/** Serializa em JSON e grava. Em falha, o valor anterior da chave permanece intacto. */
export function gravarChave<T>(chave: ChaveArmazenamento, valor: T): ResultadoOperacao {
  let texto: string | undefined;
  try {
    texto = JSON.stringify(valor);
  } catch {
    return { sucesso: false, erro: ERRO_GRAVACAO };
  }
  if (texto === undefined) return { sucesso: false, erro: ERRO_GRAVACAO };
  return gravarBruto(chave, texto);
}

export function removerChave(chave: ChaveArmazenamento): ResultadoOperacao {
  const storage = obterStorage();
  if (storage === null) return { sucesso: false, erro: ERRO_INDISPONIVEL };
  try {
    storage.removeItem(chave);
    return { sucesso: true };
  } catch {
    return { sucesso: false, erro: ERRO_REMOCAO };
  }
}

// ---------------------------------------------------------------------------
// Simulações
// ---------------------------------------------------------------------------

function chaveChat(simulacaoId: string): ChaveArmazenamento {
  return `${PREFIXO_CHAVE_CHAT}${simulacaoId}`;
}

function lerSimulacoesBrutas(): Simulacao[] {
  return lerChave<Simulacao[]>(CHAVE_SIMULACOES, []).valor;
}

function indiceDaMaisAntiga(simulacoes: Simulacao[]): number {
  let indice = 0;
  for (let i = 1; i < simulacoes.length; i++) {
    if (Date.parse(simulacoes[i].criadoEm) < Date.parse(simulacoes[indice].criadoEm)) {
      indice = i;
    }
  }
  return indice;
}

/**
 * Salva a simulação. Se o id já existe, substitui o item (sem aplicar limite).
 * Se já há 50 itens, remove a de `criadoEm` mais antiga antes de adicionar a nova.
 */
export function salvarSimulacao(simulacao: Simulacao): ResultadoOperacao {
  const lista = [...lerSimulacoesBrutas()];
  const existente = lista.findIndex((item) => item.id === simulacao.id);

  if (existente >= 0) {
    lista[existente] = simulacao;
  } else {
    while (lista.length >= SIMULACOES_MAXIMO) {
      lista.splice(indiceDaMaisAntiga(lista), 1);
    }
    lista.push(simulacao);
  }
  return gravarChave(CHAVE_SIMULACOES, lista);
}

/** Retorna as simulações em ordem decrescente de `criadoEm`. */
export function obterSimulacoes(): Simulacao[] {
  return [...lerSimulacoesBrutas()].sort((a, b) => Date.parse(b.criadoEm) - Date.parse(a.criadoEm));
}

/**
 * Remove o chat associado antes; se isso falhar, a simulação é mantida.
 * Se a gravação da lista falhar depois, o chat removido é restaurado.
 */
export function removerSimulacao(id: string): ResultadoOperacao {
  const chave = chaveChat(id);
  const chatAnterior = lerBruto(chave);

  const remocaoChat = removerChave(chave);
  if (!remocaoChat.sucesso) return remocaoChat;

  const restante = lerSimulacoesBrutas().filter((item) => item.id !== id);
  const gravacao = gravarChave(CHAVE_SIMULACOES, restante);
  if (!gravacao.sucesso) {
    if (chatAnterior !== null) gravarBruto(chave, chatAnterior);
    return gravacao;
  }
  return { sucesso: true };
}

// ---------------------------------------------------------------------------
// Rascunho
// ---------------------------------------------------------------------------

export function salvarRascunho(rascunho: Rascunho): ResultadoOperacao {
  return gravarChave(CHAVE_RASCUNHO, rascunho);
}

export function obterRascunho(): Rascunho | null {
  return lerChave<Rascunho | null>(CHAVE_RASCUNHO, null).valor;
}

export function removerRascunho(): ResultadoOperacao {
  return removerChave(CHAVE_RASCUNHO);
}

// ---------------------------------------------------------------------------
// Tema
// ---------------------------------------------------------------------------

export function salvarTema(tema: Tema): ResultadoOperacao {
  return gravarChave(CHAVE_TEMA, tema);
}

/** Retorna o tema salvo, ou `null` se ausente, inválido ou armazenamento indisponível. */
export function obterTema(): Tema | null {
  return lerChave<Tema | null>(CHAVE_TEMA, null).valor;
}

// ---------------------------------------------------------------------------
// Histórico de chat
// ---------------------------------------------------------------------------

export function salvarHistoricoChat(
  simulacaoId: string,
  historico: MensagemChat[],
): ResultadoOperacao {
  return gravarChave(chaveChat(simulacaoId), historico);
}

export function obterHistoricoChat(simulacaoId: string): MensagemChat[] {
  return lerChave<MensagemChat[]>(chaveChat(simulacaoId), []).valor;
}

export function removerHistoricoChat(simulacaoId: string): ResultadoOperacao {
  return removerChave(chaveChat(simulacaoId));
}
