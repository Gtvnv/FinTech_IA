import { Link } from 'react-router-dom';

export function SimulacaoNaoEncontrada() {
  return (
    <section className="flex flex-col items-start gap-3 rounded-lg border border-borda bg-superficie p-4">
      <h1 className="text-2xl font-bold text-texto">Simulação não encontrada</h1>
      <p className="text-texto-suave">
        Não encontramos a simulação solicitada. Ela pode ter sido excluída.
      </p>
      <Link
        to="/historico"
        className="inline-flex min-h-11 items-center rounded-lg border border-transparent bg-primaria px-4 py-2 font-semibold text-primaria-texto"
      >
        Ir para o histórico
      </Link>
    </section>
  );
}
