export type TipoObjetivo = 'viagem' | 'compra' | 'outro';

export interface Diagnostico {
  resumo: string;
  sugestoes: string[];
  rendaExtra: string[];
  planoAcao: string[];
}

export interface Simulacao {
  id: string;
  /** Data de criação em ISO 8601. */
  criadoEm: string;
  renda: number;
  gastosFixos: number;
  gastosVariaveis: number;
  objetivo: {
    tipo: TipoObjetivo;
    descricao: string;
    valorAlvo: number;
    prazoMeses: number;
  };
  diagnostico?: Diagnostico;
}

/** Dados informados no formulário, usados também pelo Construtor_Prompt. */
export type SimulacaoEntrada = Omit<Simulacao, 'id' | 'criadoEm' | 'diagnostico'>;

export type PapelMensagem = 'usuario' | 'educador';

export interface MensagemChat {
  id: string;
  papel: PapelMensagem;
  texto: string;
  /** Data de criação em ISO 8601. */
  criadoEm: string;
}

export type TipoErroServicoIA =
  | 'configuracao'
  | 'conexao'
  | 'limite-uso'
  | 'chave-invalida'
  | 'indisponibilidade'
  | 'tempo-esgotado'
  | 'resposta-invalida';

export interface ErroServicoIA {
  tipo: TipoErroServicoIA;
  mensagem: string;
}
