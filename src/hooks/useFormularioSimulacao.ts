import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TOTAL_ETAPAS_FORMULARIO } from '../data/limites';
import type { Simulacao, TipoObjetivo } from '../data/types';
import {
  obterRascunho,
  removerRascunho,
  salvarRascunho,
  salvarSimulacao,
} from '../services/storageService';
import { calcularProgresso } from '../utils/progresso';
import {
  validarDescricaoObjetivo,
  validarGasto,
  validarPrazoMeses,
  validarRenda,
  validarValorAlvo,
} from '../utils/validation';

export type CampoFormulario =
  | 'renda'
  | 'gastosFixos'
  | 'gastosVariaveis'
  | 'tipoObjetivo'
  | 'descricaoObjetivo'
  | 'valorAlvo'
  | 'prazoMeses';

/** Valores do formulário. `null` indica campo ainda não preenchido. */
export interface ValoresFormulario {
  renda: number | null;
  gastosFixos: number | null;
  gastosVariaveis: number | null;
  tipoObjetivo: TipoObjetivo;
  descricaoObjetivo: string;
  valorAlvo: number | null;
  prazoMeses: number | null;
}

export type ErrosFormulario = Partial<Record<CampoFormulario, string>>;

export const VALORES_INICIAIS: ValoresFormulario = {
  renda: null,
  gastosFixos: null,
  gastosVariaveis: null,
  tipoObjetivo: 'viagem',
  descricaoObjetivo: '',
  valorAlvo: null,
  prazoMeses: null,
};

/** Campos de cada etapa, na ordem de leitura do documento. */
export const CAMPOS_POR_ETAPA: Record<number, CampoFormulario[]> = {
  1: ['renda'],
  2: ['gastosFixos', 'gastosVariaveis'],
  3: ['tipoObjetivo', 'descricaoObjetivo', 'valorAlvo', 'prazoMeses'],
};

export const MENSAGEM_ERRO_SALVAR =
  'Não foi possível salvar a simulação. Seus dados foram mantidos; tente novamente.';

/** Debounce do rascunho; abaixo do limite de 1 s para garantir gravação "em até 1 segundo". */
const DEBOUNCE_RASCUNHO_MS = 500;

type ElementoFocavel = { focus: () => void } | null;

function numeroOuNulo(valor: unknown): number | null {
  return typeof valor === 'number' && Number.isFinite(valor) ? valor : null;
}

function validarCampo(campo: CampoFormulario, v: ValoresFormulario): string | undefined {
  // `null` vira NaN: os validadores rejeitam números não finitos.
  const num = (x: number | null) => (x === null ? Number.NaN : x);
  switch (campo) {
    case 'renda':
      return validarRenda(num(v.renda)).erro;
    case 'gastosFixos':
      return validarGasto(num(v.gastosFixos)).erro;
    case 'gastosVariaveis':
      return validarGasto(num(v.gastosVariaveis)).erro;
    case 'descricaoObjetivo':
      return validarDescricaoObjetivo(v.descricaoObjetivo).erro;
    case 'valorAlvo':
      return validarValorAlvo(num(v.valorAlvo)).erro;
    case 'prazoMeses':
      return validarPrazoMeses(num(v.prazoMeses)).erro;
    default:
      return undefined;
  }
}

/** Valida os campos de uma etapa; retorna os erros por campo (vazio quando válida). */
export function validarEtapa(etapa: number, valores: ValoresFormulario): ErrosFormulario {
  const erros: ErrosFormulario = {};
  for (const campo of CAMPOS_POR_ETAPA[etapa] ?? []) {
    const erro = validarCampo(campo, valores);
    if (erro !== undefined) erros[campo] = erro;
  }
  return erros;
}

function restaurarValores(): { etapa: number; valores: ValoresFormulario } {
  const rascunho = obterRascunho();
  if (rascunho === null) return { etapa: 1, valores: VALORES_INICIAIS };
  const v = rascunho.valores;
  const o: Partial<Simulacao['objetivo']> = v.objetivo ?? {};
  const tipo = o.tipo === 'viagem' || o.tipo === 'compra' || o.tipo === 'outro' ? o.tipo : 'viagem';
  return {
    etapa: rascunho.etapa,
    valores: {
      renda: numeroOuNulo(v.renda),
      gastosFixos: numeroOuNulo(v.gastosFixos),
      gastosVariaveis: numeroOuNulo(v.gastosVariaveis),
      tipoObjetivo: tipo,
      descricaoObjetivo: typeof o.descricao === 'string' ? o.descricao : '',
      valorAlvo: numeroOuNulo(o.valorAlvo),
      prazoMeses: numeroOuNulo(o.prazoMeses),
    },
  };
}

function paraRascunho(etapa: number, v: ValoresFormulario) {
  return {
    etapa,
    valores: {
      ...(v.renda !== null && { renda: v.renda }),
      ...(v.gastosFixos !== null && { gastosFixos: v.gastosFixos }),
      ...(v.gastosVariaveis !== null && { gastosVariaveis: v.gastosVariaveis }),
      objetivo: {
        tipo: v.tipoObjetivo,
        descricao: v.descricaoObjetivo,
        ...(v.valorAlvo !== null && { valorAlvo: v.valorAlvo }),
        ...(v.prazoMeses !== null && { prazoMeses: v.prazoMeses }),
      },
    },
    // O objetivo é parcial no rascunho.
  } as unknown as Parameters<typeof salvarRascunho>[0];
}

function gerarId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export function useFormularioSimulacao() {
  const navigate = useNavigate();
  const [inicial] = useState(restaurarValores);
  const [etapa, setEtapa] = useState(inicial.etapa);
  const [valores, setValores] = useState<ValoresFormulario>(inicial.valores);
  const [erros, setErros] = useState<ErrosFormulario>({});
  const [erroSalvar, setErroSalvar] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const campos = useRef<Partial<Record<CampoFormulario, ElementoFocavel>>>({});
  const alterado = useRef(false);
  const concluido = useRef(false);
  const salvandoRef = useRef(false);
  const estadoAtual = useRef({ etapa, valores });
  useEffect(() => {
    estadoAtual.current = { etapa, valores };
  }, [etapa, valores]);

  // Rascunho com debounce: grava após alterações de campo ou de etapa.
  useEffect(() => {
    if (!alterado.current) return undefined;
    const timer = setTimeout(() => {
      if (!concluido.current) {
        salvarRascunho(paraRascunho(etapa, valores));
      }
    }, DEBOUNCE_RASCUNHO_MS);
    return () => clearTimeout(timer);
  }, [etapa, valores]);

  const registrarCampo = useCallback(
    (campo: CampoFormulario) => (elemento: ElementoFocavel) => {
      campos.current[campo] = elemento;
    },
    [],
  );

  const focarPrimeiroInvalido = useCallback((errosAtuais: ErrosFormulario, etapaAtual: number) => {
    const primeiro = (CAMPOS_POR_ETAPA[etapaAtual] ?? []).find((c) => errosAtuais[c] !== undefined);
    if (primeiro !== undefined) campos.current[primeiro]?.focus();
  }, []);

  const alterarCampo = useCallback(
    <K extends CampoFormulario>(campo: K, valor: ValoresFormulario[K]) => {
      alterado.current = true;
      setValores((anterior) => ({ ...anterior, [campo]: valor }));
      setErros((anterior) => {
        if (anterior[campo] === undefined) return anterior;
        const resto = { ...anterior };
        delete resto[campo];
        return resto;
      });
    },
    [],
  );

  const avancar = useCallback((): boolean => {
    const errosEtapa = validarEtapa(etapa, valores);
    if (Object.keys(errosEtapa).length > 0) {
      setErros(errosEtapa);
      focarPrimeiroInvalido(errosEtapa, etapa);
      return false;
    }
    setErros({});
    if (etapa < TOTAL_ETAPAS_FORMULARIO) {
      alterado.current = true;
      setEtapa(etapa + 1);
    }
    return true;
  }, [etapa, valores, focarPrimeiroInvalido]);

  const voltar = useCallback(() => {
    if (etapa <= 1) return;
    alterado.current = true;
    setErros({});
    setEtapa(etapa - 1);
  }, [etapa]);

  const concluir = useCallback((): boolean => {
    if (salvandoRef.current) return false;
    const errosEtapa = validarEtapa(TOTAL_ETAPAS_FORMULARIO, valores);
    if (Object.keys(errosEtapa).length > 0) {
      setErros(errosEtapa);
      focarPrimeiroInvalido(errosEtapa, TOTAL_ETAPAS_FORMULARIO);
      return false;
    }
    salvandoRef.current = true;
    setSalvando(true);
    setErroSalvar(null);

    const simulacao: Simulacao = {
      id: gerarId(),
      criadoEm: new Date().toISOString(),
      renda: valores.renda as number,
      gastosFixos: valores.gastosFixos as number,
      gastosVariaveis: valores.gastosVariaveis as number,
      objetivo: {
        tipo: valores.tipoObjetivo,
        descricao: valores.descricaoObjetivo,
        valorAlvo: valores.valorAlvo as number,
        prazoMeses: valores.prazoMeses as number,
      },
    };

    const resultado = salvarSimulacao(simulacao);
    salvandoRef.current = false;
    setSalvando(false);
    if (!resultado.sucesso) {
      // Permanece na última etapa; valores e rascunho preservados.
      salvarRascunho(paraRascunho(etapa, valores));
      setErroSalvar(MENSAGEM_ERRO_SALVAR);
      return false;
    }
    concluido.current = true;
    removerRascunho();
    navigate(`/resultado/${simulacao.id}`);
    return true;
  }, [valores, etapa, navigate, focarPrimeiroInvalido]);

  // Ao desmontar, grava imediatamente um rascunho pendente (exceto após conclusão).
  useEffect(
    () => () => {
      if (alterado.current && !concluido.current) {
        const { etapa: e, valores: v } = estadoAtual.current;
        salvarRascunho(paraRascunho(e, v));
      }
    },
    [],
  );

  const progresso = useMemo(() => calcularProgresso(etapa - 1, TOTAL_ETAPAS_FORMULARIO), [etapa]);

  return {
    etapa,
    totalEtapas: TOTAL_ETAPAS_FORMULARIO,
    progresso,
    valores,
    erros,
    erroSalvar,
    salvando,
    alterarCampo,
    avancar,
    voltar,
    concluir,
    registrarCampo,
  };
}
