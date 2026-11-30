import { Link, Outlet, useLocation } from 'react-router-dom';
import { Header } from '../shared';
import { ErrorBoundary } from './ErrorBoundary';
import { ThemeToggle } from './ThemeToggle';

const ESTILO_LINK =
  'inline-flex min-h-11 items-center rounded-lg px-3 font-semibold text-texto hover:underline';

export function RootLayout() {
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen bg-fundo text-texto">
      <Header titulo="PlanejAI">
        <nav aria-label="Navegação principal" className="flex items-center gap-2">
          <Link to="/" className={ESTILO_LINK}>
            Início
          </Link>
          <Link to="/historico" className={ESTILO_LINK}>
            Histórico
          </Link>
        </nav>
        <ThemeToggle />
      </Header>
      <main>
        {/* A chave reinicia o ErrorBoundary ao navegar para outra rota. */}
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
    </div>
  );
}
