import type { ReactNode } from 'react';

export interface PageHeroProps {
  titulo: string;
  descricao?: string;
  /** Conteúdo opcional abaixo da descrição (ex.: botão de chamada para ação). */
  children?: ReactNode;
}

export function PageHero({ titulo, descricao, children }: PageHeroProps) {
  return (
    <section className="flex flex-col items-center gap-3 px-4 py-10 text-center">
      <h1 className="text-3xl font-bold text-texto">{titulo}</h1>
      {descricao ? <p className="max-w-prose text-texto-suave">{descricao}</p> : null}
      {children}
    </section>
  );
}
