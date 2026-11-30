import { Lightbulb, ListChecks, type LucideIcon, Sparkles, Wallet } from 'lucide-react';
import type { Diagnostico } from '../../data/types';

export interface CartaoInsightProps {
  titulo: string;
  icone: LucideIcon;
  /** Texto corrido (resumo) ou lista de itens. */
  conteudo: string | string[];
  /** Lista numerada (plano de ação) em vez de marcadores. */
  numerada?: boolean;
}

export function CartaoInsight({
  titulo,
  icone: Icone,
  conteudo,
  numerada = false,
}: CartaoInsightProps) {
  const Lista = numerada ? 'ol' : 'ul';
  const estiloLista = numerada ? 'list-decimal' : 'list-disc';

  return (
    <article className="rounded-lg border border-borda bg-superficie p-4">
      <h3 className="flex items-center gap-2 text-lg font-semibold text-texto">
        <Icone aria-hidden="true" className="size-5 shrink-0 text-primaria" />
        {titulo}
      </h3>
      {typeof conteudo === 'string' ? (
        <p className="mt-3 text-texto">{conteudo}</p>
      ) : conteudo.length === 0 ? (
        <p className="mt-3 text-texto-suave">Nenhum item para exibir.</p>
      ) : (
        <Lista className={`mt-3 flex flex-col gap-2 pl-5 text-texto ${estiloLista}`}>
          {conteudo.map((item, indice) => (
            <li key={`${indice}-${item}`}>{item}</li>
          ))}
        </Lista>
      )}
    </article>
  );
}

export interface CartoesDiagnosticoProps {
  diagnostico: Diagnostico;
}

/** Os 4 cartões de insight, na ordem: resumo, sugestões, renda extra e plano de ação. */
export function CartoesDiagnostico({ diagnostico }: CartoesDiagnosticoProps) {
  return (
    <div className="flex flex-col gap-4">
      <CartaoInsight titulo="Resumo" icone={Wallet} conteudo={diagnostico.resumo} />
      <CartaoInsight
        titulo="Sugestões práticas"
        icone={Lightbulb}
        conteudo={diagnostico.sugestoes}
      />
      <CartaoInsight
        titulo="Ideias de renda extra"
        icone={Sparkles}
        conteudo={diagnostico.rendaExtra}
      />
      <CartaoInsight
        titulo="Plano de ação"
        icone={ListChecks}
        conteudo={diagnostico.planoAcao}
        numerada
      />
    </div>
  );
}
