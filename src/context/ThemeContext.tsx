/* eslint-disable react-refresh/only-export-components --
   O design exige que `resolverTemaInicial`, `ThemeProvider` e `useTheme`
   sejam exportados de `src/context/ThemeContext.tsx`. */
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { obterTema, salvarTema, type Tema } from '../services/storageService';

export type { Tema };

export interface ThemeContextValue {
  tema: Tema;
  alternarTema: () => void;
}

/**
 * Resolve o tema inicial. Um valor salvo exatamente igual a "claro" ou "escuro"
 * é respeitado; qualquer outro valor (null, vazio, inesperado) cai na
 * preferência do sistema.
 */
export function resolverTemaInicial(temaSalvo: string | null, prefersDark: boolean): Tema {
  if (temaSalvo === 'claro' || temaSalvo === 'escuro') return temaSalvo;
  return prefersDark ? 'escuro' : 'claro';
}

function sistemaPrefereEscuro(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false;
  } catch {
    return false;
  }
}

function lerTemaSalvo(): string | null {
  try {
    return obterTema();
  } catch {
    return null;
  }
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [tema, setTema] = useState<Tema>(() =>
    resolverTemaInicial(lerTemaSalvo(), sistemaPrefereEscuro()),
  );

  // Aplica o tema antes da pintura para evitar flash de tema incorreto.
  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-tema', tema);
  }, [tema]);

  const alternarTema = useCallback(() => {
    const proximo: Tema = tema === 'claro' ? 'escuro' : 'claro';
    setTema(proximo);
    try {
      // Falha de armazenamento é ignorada: a alternância segue válida na sessão.
      salvarTema(proximo);
    } catch {
      /* sem mensagem de erro */
    }
  }, [tema]);

  const valor = useMemo(() => ({ tema, alternarTema }), [tema, alternarTema]);

  return <ThemeContext.Provider value={valor}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const contexto = useContext(ThemeContext);
  if (!contexto) {
    throw new Error('useTheme deve ser usado dentro de um ThemeProvider');
  }
  return contexto;
}
