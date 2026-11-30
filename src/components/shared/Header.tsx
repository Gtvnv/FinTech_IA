import type { ReactNode } from 'react';

export interface HeaderProps {
  titulo: string;
  /** Conteúdo opcional exibido à direita do título (ex.: ações). */
  children?: ReactNode;
}

export function Header({ titulo, children }: HeaderProps) {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-borda bg-superficie px-4 py-3">
      <p className="text-lg font-bold text-texto">{titulo}</p>
      {children ? <div className="flex items-center gap-2">{children}</div> : null}
    </header>
  );
}
