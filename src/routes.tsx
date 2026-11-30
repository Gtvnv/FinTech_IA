import { createBrowserRouter, createMemoryRouter, type RouteObject } from 'react-router-dom';
import { RootLayout } from './components/layout/RootLayout';
import { FormularioPage } from './pages/FormularioPage';
import { HistoricoPage } from './pages/HistoricoPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ResultadoPage } from './pages/ResultadoPage';

/** Definição das rotas, reutilizável em testes com `createMemoryRouter`. */
export function criarRotas(): RouteObject[] {
  return [
    {
      path: '/',
      element: <RootLayout />,
      children: [
        { index: true, element: <FormularioPage /> },
        { path: 'resultado/:id', element: <ResultadoPage /> },
        { path: 'historico', element: <HistoricoPage /> },
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ];
}

export function criarRoteador() {
  return createBrowserRouter(criarRotas());
}

export function criarRoteadorEmMemoria(entradas: string[] = ['/']) {
  return createMemoryRouter(criarRotas(), { initialEntries: entradas });
}
