import { cleanup, render, screen, within } from '@testing-library/react';
import { RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from './context/ThemeContext';
import { criarRoteadorEmMemoria } from './routes';

// As páginas são substituídas em paralelo: o teste valida só o roteamento e o layout.
vi.mock('./pages/FormularioPage', () => ({
  FormularioPage: () => <div data-testid="pagina-formulario" />,
}));
vi.mock('./pages/ResultadoPage', () => ({
  ResultadoPage: () => <div data-testid="pagina-resultado" />,
}));
vi.mock('./pages/HistoricoPage', () => ({
  HistoricoPage: () => <div data-testid="pagina-historico" />,
}));

function renderizarRota(caminho: string) {
  const roteador = criarRoteadorEmMemoria([caminho]);
  render(
    <ThemeProvider>
      <RouterProvider router={roteador} />
    </ThemeProvider>,
  );
  return roteador;
}

function expectCabecalhoPresente() {
  const nav = screen.getByRole('navigation', { name: 'Navegação principal' });
  expect(within(nav).getByRole('link', { name: 'Início' })).toHaveAttribute('href', '/');
  expect(within(nav).getByRole('link', { name: 'Histórico' })).toHaveAttribute(
    'href',
    '/historico',
  );
  expect(screen.getByRole('button', { name: /Ativar tema (escuro|claro)/ })).toBeInTheDocument();
}

describe('roteamento', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn() }),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('renderiza a página de formulário em "/"', () => {
    renderizarRota('/');
    expect(screen.getByTestId('pagina-formulario')).toBeInTheDocument();
    expectCabecalhoPresente();
  });

  it('renderiza a página de resultado em "/resultado/:id"', () => {
    renderizarRota('/resultado/abc-123');
    expect(screen.getByTestId('pagina-resultado')).toBeInTheDocument();
    expectCabecalhoPresente();
  });

  it('renderiza a página de histórico em "/historico"', () => {
    renderizarRota('/historico');
    expect(screen.getByTestId('pagina-historico')).toBeInTheDocument();
    expectCabecalhoPresente();
  });

  it('renderiza a página não encontrada com link para "/" e mantém o cabeçalho', () => {
    renderizarRota('/rota-que-nao-existe');
    expect(screen.getByRole('heading', { name: 'Página não encontrada' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar para o início' })).toHaveAttribute('href', '/');
    expect(screen.queryByTestId('pagina-formulario')).not.toBeInTheDocument();
    expectCabecalhoPresente();
  });
});
