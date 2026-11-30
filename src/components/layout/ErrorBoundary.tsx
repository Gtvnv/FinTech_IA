import { Component, type ErrorInfo, type ReactNode } from 'react';

export interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  erro: Error | null;
}

/**
 * Captura exceções não tratadas de renderização e exibe uma tela de erro em
 * português com link para `/`, em vez de uma página em branco (Requisito 12.11).
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { erro: null };

  static getDerivedStateFromError(erro: Error): ErrorBoundaryState {
    return { erro };
  }

  componentDidCatch(erro: Error, info: ErrorInfo): void {
    console.error('Erro de renderização não tratado:', erro, info.componentStack);
  }

  render(): ReactNode {
    if (!this.state.erro) return this.props.children;

    return (
      <section role="alert" className="mx-auto max-w-xl px-4 py-12 text-center">
        <h1 className="mb-3 text-2xl font-bold text-texto">Algo deu errado</h1>
        <p className="mb-6 text-texto-suave">
          Ocorreu um erro inesperado ao exibir esta página. Volte para o início e tente novamente.
        </p>
        {/* Link nativo: funciona mesmo se o contexto do roteador estiver comprometido. */}
        <a
          href="/"
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primaria px-4 py-2 font-semibold text-primaria-texto"
        >
          Voltar para o início
        </a>
      </section>
    );
  }
}
