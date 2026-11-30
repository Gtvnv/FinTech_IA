import type { Simulacao } from '../../data/types';
import { formatarBRL } from '../../utils/currencyMask';

export interface ResumoSimulacaoProps {
  simulacao: Simulacao;
}

function formatarSaldo(saldo: number): string {
  const valor = formatarBRL(saldo);
  return saldo < 0 ? `-${valor}` : valor;
}

export function ResumoSimulacao({ simulacao }: ResumoSimulacaoProps) {
  const { renda, gastosFixos, gastosVariaveis, objetivo } = simulacao;
  const saldoMensal = renda - gastosFixos - gastosVariaveis;

  const itens: { rotulo: string; valor: string; destaque?: 'negativo' }[] = [
    { rotulo: 'Renda mensal', valor: formatarBRL(renda) },
    { rotulo: 'Gastos fixos', valor: formatarBRL(gastosFixos) },
    { rotulo: 'Gastos variáveis', valor: formatarBRL(gastosVariaveis) },
    {
      rotulo: 'Saldo mensal',
      valor: formatarSaldo(saldoMensal),
      destaque: saldoMensal < 0 ? 'negativo' : undefined,
    },
    { rotulo: 'Valor-alvo', valor: formatarBRL(objetivo.valorAlvo) },
    {
      rotulo: 'Prazo',
      valor: `${objetivo.prazoMeses} ${objetivo.prazoMeses === 1 ? 'mês' : 'meses'}`,
    },
  ];

  return (
    <section
      aria-labelledby="resumo-simulacao-titulo"
      className="rounded-lg border border-borda bg-superficie p-4"
    >
      <h2 id="resumo-simulacao-titulo" className="text-lg font-semibold text-texto">
        Sua simulação
      </h2>
      <p className="mt-1 text-texto-suave">Objetivo: {objetivo.descricao}</p>
      <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {itens.map((item) => (
          <div key={item.rotulo} className="flex flex-col">
            <dt className="text-sm text-texto-suave">{item.rotulo}</dt>
            <dd
              className={`font-semibold ${item.destaque === 'negativo' ? 'text-erro' : 'text-texto'}`}
            >
              {item.valor}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
