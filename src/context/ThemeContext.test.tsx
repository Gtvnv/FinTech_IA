import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHAVE_TEMA, obterTema } from '../services/storageService';
import { resolverTemaInicial, ThemeProvider, useTheme } from './ThemeContext';

function Consumidor() {
  const { tema, alternarTema } = useTheme();
  return (
    <button type="button" onClick={alternarTema}>
      {tema}
    </button>
  );
}

function stubPrefersDark(escuro: boolean) {
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: escuro }));
}

function renderizar() {
  return render(
    <ThemeProvider>
      <Consumidor />
    </ThemeProvider>,
  );
}

describe('resolverTemaInicial', () => {
  it('respeita o tema salvo válido, ignorando a preferência do sistema', () => {
    expect(resolverTemaInicial('claro', true)).toBe('claro');
    expect(resolverTemaInicial('escuro', false)).toBe('escuro');
  });

  it('usa a preferência do sistema quando o valor salvo é ausente ou inválido', () => {
    expect(resolverTemaInicial(null, true)).toBe('escuro');
    expect(resolverTemaInicial(null, false)).toBe('claro');
    expect(resolverTemaInicial('roxo', true)).toBe('escuro');
    expect(resolverTemaInicial('', false)).toBe('claro');
    expect(resolverTemaInicial('ESCURO', false)).toBe('claro');
  });
});

describe('ThemeProvider', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-tema');
    stubPrefersDark(false);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('aplica o tema salvo na carga', () => {
    window.localStorage.setItem(CHAVE_TEMA, JSON.stringify('escuro'));
    renderizar();
    expect(document.documentElement).toHaveAttribute('data-tema', 'escuro');
    expect(screen.getByRole('button')).toHaveTextContent('escuro');
  });

  it('segue a preferência escura do sistema sem tema salvo', () => {
    stubPrefersDark(true);
    renderizar();
    expect(document.documentElement).toHaveAttribute('data-tema', 'escuro');
  });

  it('usa o tema claro quando o sistema prefere claro e não há tema salvo', () => {
    renderizar();
    expect(document.documentElement).toHaveAttribute('data-tema', 'claro');
  });

  it('ignora tema salvo inválido e cai na preferência do sistema', () => {
    window.localStorage.setItem(CHAVE_TEMA, JSON.stringify('roxo'));
    stubPrefersDark(true);
    renderizar();
    expect(document.documentElement).toHaveAttribute('data-tema', 'escuro');
  });

  it('alterna o tema, atualiza data-tema e grava via storageService', () => {
    renderizar();
    expect(document.documentElement).toHaveAttribute('data-tema', 'claro');

    act(() => screen.getByRole('button').click());
    expect(document.documentElement).toHaveAttribute('data-tema', 'escuro');
    expect(obterTema()).toBe('escuro');

    act(() => screen.getByRole('button').click());
    expect(document.documentElement).toHaveAttribute('data-tema', 'claro');
    expect(obterTema()).toBe('claro');
  });

  it('funciona sem erro com armazenamento indisponível', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('indisponível');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('indisponível');
    });

    expect(() => renderizar()).not.toThrow();
    expect(document.documentElement).toHaveAttribute('data-tema', 'claro');

    expect(() => act(() => screen.getByRole('button').click())).not.toThrow();
    expect(document.documentElement).toHaveAttribute('data-tema', 'escuro');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
