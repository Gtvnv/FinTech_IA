import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="mx-auto max-w-xl px-4 py-12 text-center">
      <h1 className="mb-3 text-2xl font-bold text-texto">Página não encontrada</h1>
      <p className="mb-6 text-texto-suave">O endereço acessado não corresponde a nenhuma página.</p>
      <Link
        to="/"
        className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primaria px-4 py-2 font-semibold text-primaria-texto"
      >
        Voltar para o início
      </Link>
    </section>
  );
}
